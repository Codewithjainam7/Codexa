/**
 * Codexa High-Throughput Context-Aware CLI File Scanner
 * Inspects files recursively with lexical comment/docstring stripping,
 * test/vendor filtering, file-level sanitizer context, and deduplication.
 */

const fs = require("node:fs");
const path = require("node:path");
const { getRulesForExtension } = require("./rules");
const { analyzeJsTsStructure } = require("./jsAstAnalyzer");

const IGNORED_DIRS = new Set([
  ".git",
  ".github",
  "node_modules",
  "target",
  "dist",
  "build",
  ".staging",
  ".idea",
  ".vscode",
  ".next",
  "vendor",
  "bin",
  "obj",
  "coverage",
  ".venv",
  "venv",
  "__pycache__",
  "test",
  "tests",
  "__tests__",
  "fixtures",
  "fixture",
  "mocks",
  "mock",
  "docs",
  "documentation"
]);

const IGNORED_FILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "cargo.lock",
  "composer.lock",
  "poetry.lock"
]);

const IGNORED_FILE_PATTERNS = [
  /\.min\.(?:js|css)$/i,
  /\.bundle\.js$/i,
  /\.chunk\.js$/i,
  /^vendor-/i,
  /\.(?:test|spec)\.(?:js|jsx|ts|tsx|mjs|cjs|py)$/i,
  /Test\.java$/i,
  /_test\.(?:go|py)$/i,
  /\.(?:md|markdown|txt|rst|adoc|map|png|jpg|jpeg|gif|svg|ico|woff2?|ttf|pdf|zip|jar|class)$/i
];

// Known dependency vulnerabilities for offline SBOM scanning
const ADVISORIES = [
  { match: /log4j-core.*2\.(?:[0-9]|1[0-4]|1[5-6])\./, id: "CVE-2021-44228", severity: "CRITICAL", desc: "Log4j JNDI LDAP Remote Code Execution" },
  { match: /spring-beans.*5\.(?:2\.[0-9]|3\.[0-9]|3\.1[0-7])\./, id: "CVE-2022-22965", severity: "CRITICAL", desc: "Spring4Shell ClassLoader DataBinder RCE" },
  { match: /snakeyaml.*1\.(?:[0-9]|[1-2][0-9]|3[0-2])\./, id: "CVE-2022-1471", severity: "CRITICAL", desc: "SnakeYAML Constructor Remote Code Execution" },
  { match: /lodash.*(?:3\.|4\.(?:[0-9]|1[0-6])\.)/, id: "CVE-2021-23337", severity: "HIGH", desc: "Lodash Prototype Pollution via template function" }
];

/**
 * Strips single-line and multi-line comments while preserving exact 1:1 line numbers
 * so commented-out examples, JSDoc blocks, and Python docstrings do not trigger false positives.
 */
function preprocessLines(lines, ext) {
  const lowerExt = (ext || "").toLowerCase();
  const isPython = lowerExt === ".py";
  const isYamlOrHashLang = isPython || lowerExt === ".yml" || lowerExt === ".yaml" || lowerExt === ".rb" || lowerExt === ".conf" || lowerExt === "";
  const isSql = lowerExt === ".sql";

  const codeLines = new Array(lines.length);
  let inBlockComment = false;
  let pyTripleQuote = null;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (!line) {
      codeLines[i] = "";
      continue;
    }

    if (isPython) {
      const trimmed = line.trim();
      if (pyTripleQuote) {
        if (trimmed.includes(pyTripleQuote)) {
          pyTripleQuote = null;
        }
        codeLines[i] = "";
        continue;
      }
      if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
        const marker = trimmed.startsWith('"""') ? '"""' : "'''";
        const rest = trimmed.slice(3);
        if (!rest.includes(marker)) {
          pyTripleQuote = marker;
        }
        codeLines[i] = "";
        continue;
      }
    }

    if (!isYamlOrHashLang) {
      let out = "";
      let inSingle = false;
      let inDouble = false;
      let inBacktick = false;

      for (let j = 0; j < line.length; j++) {
        const ch = line[j];
        const next = j + 1 < line.length ? line[j + 1] : "";

        if (inBlockComment) {
          if (ch === "*" && next === "/") {
            inBlockComment = false;
            j++;
          }
          continue;
        }

        if (!inSingle && !inDouble && !inBacktick) {
          if (ch === "/" && next === "*") {
            inBlockComment = true;
            j++;
            continue;
          }
          if (ch === "/" && next === "/") {
            break;
          }
          if (isSql && ch === "-" && next === "-") {
            break;
          }
        }

        if (ch === "\\" && (inSingle || inDouble || inBacktick)) {
          out += ch + next;
          j++;
          continue;
        }
        if (ch === "'" && !inDouble && !inBacktick) inSingle = !inSingle;
        else if (ch === '"' && !inSingle && !inBacktick) inDouble = !inDouble;
        else if (ch === "`" && !inSingle && !inDouble) inBacktick = !inBacktick;

        out += ch;
      }
      codeLines[i] = out;
    } else {
      // Hash-comment languages (Python, YAML, Ruby, Dockerfile, Conf): strip full-line and unquoted trailing # comments
      const trimmed = line.trim();
      if (trimmed.startsWith("#")) {
        codeLines[i] = "";
      } else {
        let out = "";
        let inSingle = false;
        let inDouble = false;
        for (let j = 0; j < line.length; j++) {
          const ch = line[j];
          const next = j + 1 < line.length ? line[j + 1] : "";
          if (ch === "\\" && (inSingle || inDouble)) {
            out += ch + next;
            j++;
            continue;
          }
          if (ch === "'" && !inDouble) inSingle = !inSingle;
          else if (ch === '"' && !inSingle) inDouble = !inDouble;
          else if (ch === "#" && !inSingle && !inDouble && (j === 0 || /\s/.test(line[j - 1]))) {
            break;
          }
          out += ch;
        }
        codeLines[i] = out;
      }
    }
  }

  return codeLines;
}

function shouldSkipPath(filePath, rootDir) {
  const rel = path.relative(rootDir, filePath).replace(/\\/g, "/");
  const base = path.basename(filePath);
  if (IGNORED_FILES.has(base.toLowerCase())) return true;
  if (IGNORED_FILE_PATTERNS.some(p => p.test(base))) return true;

  // Support path patterns in root .codexaignore (entries containing / or *)
  const ignoreFile = path.join(rootDir, ".codexaignore");
  if (fs.existsSync(ignoreFile)) {
    try {
      const raw = fs.readFileSync(ignoreFile, "utf8");
      for (const entry of raw.split(/\r?\n/)) {
        const pat = entry.trim().replace(/\\/g, "/");
        if (!pat || pat.startsWith("#") || /^CR-/i.test(pat)) continue;
        if (pat.endsWith("/") && (rel.startsWith(pat) || rel.includes(`/${pat}`))) return true;
        if (pat.includes("*")) {
          const re = new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
          if (re.test(rel) || re.test(base)) return true;
        } else if (rel === pat || base === pat) {
          return true;
        }
      }
    } catch {
      // ignore unreadable .codexaignore
    }
  }

  // Exclude Codexa's own rule definitions, compiled static bundles, and test harness scripts
  const lowerRel = rel.toLowerCase();
  if (
    lowerRel.includes("rules/") ||
    lowerRel.includes("playgroundview") ||
    lowerRel.endsWith("rules.js") ||
    lowerRel.includes("static/assets/") ||
    lowerRel.includes("resources/static/") ||
    lowerRel.includes("public/assets/") ||
    /^scripts\/test-/.test(lowerRel) ||
    lowerRel.includes("/test-")
  ) {
    return true;
  }
  return false;
}

function scanFile(filePath, rootDir = process.cwd(), options = {}) {
  const ext = path.extname(filePath);
  const relativePath = path.relative(rootDir, filePath).replace(/\\/g, "/");
  const fileName = path.basename(filePath);
  const baseUpper = fileName.toLowerCase();
  const findings = [];

  if (!options.force && shouldSkipPath(filePath, rootDir)) {
    return { findings, lineCount: 0 };
  }

  let content;
  try {
    content = fs.readFileSync(filePath, "utf8");
  } catch (e) {
    return { findings, lineCount: 0 };
  }

  const lines = content.split(/\r?\n/);
  const codeLines = preprocessLines(lines, ext);
  const codeContent = codeLines.join("\n");

  // Support extensionless Dockerfiles
  const effectiveExt = baseUpper === "dockerfile" || baseUpper.startsWith("dockerfile.")
    ? "dockerfile"
    : ext;
  const rules = getRulesForExtension(effectiveExt);

  const seenKeys = new Set();

  // 1. Static Rule Pattern Evaluation with File & Neighbor Context
  for (let i = 0; i < codeLines.length; i++) {
    const rawLine = lines[i];
    const codeLine = codeLines[i];
    const lineNum = i + 1;

    if (!codeLine || !codeLine.trim()) {
      continue;
    }

    // Inline suppression support (// codexa-ignore CR-XXX)
    const prevRaw = i > 0 ? lines[i - 1] : "";
    const ctx = {
      fileContent: content,
      codeContent,
      lines,
      codeLines,
      ext: effectiveExt,
      fileName,
      index: i
    };

    for (const rule of rules) {
      // Check inline ignore
      const suppressRegex = new RegExp(`codexa-(?:ignore|disable)\\s+${rule.id}\\b`, "i");
      if (suppressRegex.test(rawLine) || suppressRegex.test(prevRaw)) {
        continue;
      }

      const match = rule.check(codeLine, lineNum, ctx);
      if (match) {
        const dedupKey = `${relativePath}:${lineNum}:${rule.id}`;
        if (seenKeys.has(dedupKey)) {
          continue;
        }
        seenKeys.add(dedupKey);

        findings.push({
          ruleId: rule.id,
          title: rule.title,
          category: rule.category,
          severity: rule.severity,
          cwe: rule.cwe,
          file: relativePath,
          line: lineNum,
          snippet: rawLine.trim().slice(0, 120),
          description: match.description,
          remediation: match.remediation
        });
      }
    }
  }

  // 2. Two-Line SQL Variable Taint Propagation Check (Java, JS/TS, Python f-string/format, Go fmt.Sprintf)
  const taintedSqlVars = new Set();
  const sqlVarAssignRegex = /(?:String|const|let|var)?\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*:?=\s*(?:f?["'`](?:SELECT|INSERT|UPDATE|DELETE)\b[^"'`]*["'`]\s*(?:\+|%\s*[a-zA-Z_(]|\.format\()|f["'`](?:SELECT|INSERT|UPDATE|DELETE)\b[^"'`]*\{[^}]+\}|`(?:SELECT|INSERT|UPDATE|DELETE)\b[^`]*\$\{|fmt\.Sprintf\s*\(\s*["'`](?:SELECT|INSERT|UPDATE|DELETE)\b)/i;
  const sqlSinkVarRegex = /(?:executeQuery|executeUpdate|createNativeQuery|cursor\.execute|db\.query|db\.Query|db\.Exec|pool\.query)\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:,|\))/;

  for (let i = 0; i < codeLines.length; i++) {
    const cl = codeLines[i];
    const assignMatch = cl.match(sqlVarAssignRegex);
    if (assignMatch) {
      taintedSqlVars.add(assignMatch[1]);
    }
    const sinkMatch = cl.match(sqlSinkVarRegex);
    if (sinkMatch && taintedSqlVars.has(sinkMatch[1])) {
      const lineNum = i + 1;
      const dedupKey = `${relativePath}:${lineNum}:CWE-89`;
      if (!seenKeys.has(dedupKey)) {
        seenKeys.add(dedupKey);
        findings.push({
          ruleId: "CR-SQL-001",
          title: "SQL Injection via Dynamic Variable Flow",
          category: "SECURITY",
          severity: "CRITICAL",
          cwe: "CWE-89",
          file: relativePath,
          line: lineNum,
          snippet: lines[i].trim().slice(0, 120),
          description: `Tainted dynamic SQL variable '${sinkMatch[1]}' flows into query execution sink without parameterization.`,
          remediation: "Use parameterized PreparedStatement placeholders ('?' or '$1') instead of building dynamic SQL strings."
        });
      }
    }
  }

  // 2b. Command Variable Taint Propagation (Go fmt.Sprintf -> exec.Command / Python f-string -> subprocess shell=True)
  const taintedCmdVars = new Set();
  const cmdVarAssignRegex = /(?:const|let|var)?\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*:?=\s*(?:fmt\.Sprintf\s*\(|f["'][^"']*\{[^}]+\}|`[^`]*\$\{[^}]+\})/i;
  const cmdSinkVarRegex = /(?:exec\.Command\s*\(\s*["'](?:sh|bash|cmd)["']\s*,\s*["']-c["']\s*,\s*([a-zA-Z_][a-zA-Z0-9_]*)|subprocess\.(?:run|Popen|call)\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*,[^)]*shell\s*=\s*True)/i;

  for (let i = 0; i < codeLines.length; i++) {
    const cl = codeLines[i];
    const assignMatch = cl.match(cmdVarAssignRegex);
    if (assignMatch) {
      taintedCmdVars.add(assignMatch[1]);
    }
    const sinkMatch = cl.match(cmdSinkVarRegex);
    const varName = sinkMatch && (sinkMatch[1] || sinkMatch[2]);
    if (varName && taintedCmdVars.has(varName)) {
      const lineNum = i + 1;
      const dedupKey = `${relativePath}:${lineNum}:CR-CMD-001`;
      if (!seenKeys.has(dedupKey)) {
        seenKeys.add(dedupKey);
        findings.push({
          ruleId: "CR-CMD-001",
          title: "OS Command Injection via Tainted Variable",
          category: "SECURITY",
          severity: "CRITICAL",
          cwe: "CWE-78",
          file: relativePath,
          line: lineNum,
          snippet: lines[i].trim().slice(0, 120),
          description: `Formatted command variable '${varName}' flows into shell execution sink.`,
          remediation: "Pass arguments as an explicit array with shell disabled."
        });
      }
    }
  }

  // 2c. SSRF & Path Traversal Variable Taint Propagation (Python f-string / Go fmt.Sprintf)
  const taintedUrlOrPathVars = new Set();
  const urlPathAssignRegex = /(?:const|let|var)?\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*:?=\s*(?:fmt\.Sprintf\s*\(\s*["'](?:https?:\/\/|\/)|f["'](?:https?:\/\/|\/)[^"']*\{[^}]+\})/i;
  const ssrfSinkVarRegex = /(?:requests\.(?:get|post|put|delete)|urllib\.request\.urlopen|http\.(?:Get|Post))\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:,|\))/;
  const pathSinkVarRegex = /(?:os\.(?:Open|ReadFile)|open)\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:,|\))/;

  for (let i = 0; i < codeLines.length; i++) {
    const cl = codeLines[i];
    const assignMatch = cl.match(urlPathAssignRegex);
    if (assignMatch) {
      taintedUrlOrPathVars.add(assignMatch[1]);
    }
    const ssrfMatch = cl.match(ssrfSinkVarRegex);
    if (ssrfMatch && taintedUrlOrPathVars.has(ssrfMatch[1])) {
      const lineNum = i + 1;
      const dedupKey = `${relativePath}:${lineNum}:CR-SEC-004`;
      if (!seenKeys.has(dedupKey)) {
        seenKeys.add(dedupKey);
        findings.push({
          ruleId: "CR-SEC-004",
          title: "SSRF via Dynamically Formatted URL Variable",
          category: "SECURITY",
          severity: "HIGH",
          cwe: "CWE-918",
          file: relativePath,
          line: lineNum,
          snippet: lines[i].trim().slice(0, 120),
          description: `Formatted URL variable '${ssrfMatch[1]}' flows into outbound HTTP client call.`,
          remediation: "Validate target hostnames against an explicit allowlist before issuing outbound requests."
        });
      }
    }
    const pathMatch = cl.match(pathSinkVarRegex);
    if (pathMatch && taintedUrlOrPathVars.has(pathMatch[1])) {
      const lineNum = i + 1;
      const dedupKey = `${relativePath}:${lineNum}:CR-PATH-001`;
      if (!seenKeys.has(dedupKey)) {
        seenKeys.add(dedupKey);
        findings.push({
          ruleId: "CR-PATH-001",
          title: "Path Traversal via Dynamically Formatted File Path",
          category: "SECURITY",
          severity: "HIGH",
          cwe: "CWE-22",
          file: relativePath,
          line: lineNum,
          snippet: lines[i].trim().slice(0, 120),
          description: `Formatted path variable '${pathMatch[1]}' flows into file system sink without canonical prefix check.`,
          remediation: "Resolve the canonical path and verify it stays within the intended base directory."
        });
      }
    }
  }

  // 3. Structural Multi-Line JS/TS Analysis (Template SQL & Dynamic eval/Function)
  if ([".js", ".jsx", ".ts", ".tsx", ".mjs"].includes(ext)) {
    const astFindings = analyzeJsTsStructure(content, relativePath);
    for (const af of astFindings) {
      const dedupKey = `${relativePath}:${af.line}:${af.cwe}`;
      if (!seenKeys.has(dedupKey)) {
        seenKeys.add(dedupKey);
        findings.push(af);
      }
    }
  }

  // 4. Manifest Dependency Audit (pom.xml, package.json, requirements.txt)
  if (fileName === "pom.xml" || fileName === "package.json" || fileName === "requirements.txt") {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNum = i + 1;
      for (const adv of ADVISORIES) {
        if (adv.match.test(line)) {
          findings.push({
            ruleId: "CR-DEP-001",
            title: `Vulnerable Dependency: ${adv.id}`,
            category: "SECURITY",
            severity: adv.severity,
            cwe: "CWE-1395",
            file: relativePath,
            line: lineNum,
            snippet: line.trim().slice(0, 120),
            description: `${adv.desc} (${adv.id}) detected in manifest.`,
            remediation: "Upgrade the vulnerable library version to the latest patched release."
          });
        }
      }
    }
  }

  return { findings, lineCount: lines.length, halstead: computeHalsteadMetrics(content, lines.length) };
}

function computeHalsteadMetrics(content, lineCount) {
  const operators = new Set([
    "+", "-", "*", "/", "%", "=", "+=", "-=", "*=", "/=",
    "==", "!=", "<", ">", "<=", ">=", "&&", "||", "!", "&", "|", "^",
    "?", ":", "->", "=>", ".", ",", ";", "(", ")", "[", "]", "{", "}"
  ]);
  const tokens = content.match(/([a-zA-Z_][a-zA-Z0-9_]*)|([0-9]+(?:\.[0-9]+)?)|([+\-*/%=!<>|&^?:.,;()[\]{}]+)/g) || [];
  let n1 = 0, n2 = 0;
  const eta1 = new Set(), eta2 = new Set();
  for (const t of tokens) {
    if (operators.has(t)) {
      eta1.add(t);
      n1++;
    } else {
      eta2.add(t);
      n2++;
    }
  }
  const u1 = Math.max(1, eta1.size);
  const u2 = Math.max(1, eta2.size);
  const vocabulary = u1 + u2;
  const length = n1 + n2;
  const volume = length > 0 ? length * Math.log2(vocabulary) : 0;
  const difficulty = (u1 / 2) * (n2 / u2);
  const effort = difficulty * volume;
  const rawMI = 171 - (5.2 * Math.log(Math.max(1, volume))) - (16.2 * Math.log(Math.max(1, lineCount)));
  const mi = Math.max(0, Math.min(100, Math.round((rawMI / 171) * 100)));
  return { vocabulary, length, volume: Math.round(volume), difficulty: Math.round(difficulty * 10) / 10, effort: Math.round(effort), maintainabilityIndex: mi };
}

function walkDirectory(dir, fileList = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name.toLowerCase())) {
        walkDirectory(fullPath, fileList);
      }
    } else if (entry.isFile()) {
      const lower = entry.name.toLowerCase();
      if (!IGNORED_FILES.has(lower) && !IGNORED_FILE_PATTERNS.some(p => p.test(entry.name))) {
        fileList.push(fullPath);
      }
    }
  }
  return fileList;
}

function calculateReadinessScore(findings) {
  let critical = 0;
  let high = 0;
  let medium = 0;
  let low = 0;
  let info = 0;

  for (const f of findings) {
    switch (f.severity) {
      case "CRITICAL": critical++; break;
      case "HIGH": high++; break;
      case "MEDIUM": medium++; break;
      case "LOW": low++; break;
      default: info++; break;
    }
  }

  const penalty = (critical * 25) + (high * 15) + (medium * 8) + (low * 3);
  const score = Math.max(0, Math.min(100, Math.round(100 - penalty)));

  let grade = "F";
  if (score >= 95) grade = "A+";
  else if (score >= 90) grade = "A";
  else if (score >= 80) grade = "B";
  else if (score >= 70) grade = "C";
  else if (score >= 60) grade = "D";

  let status = "PRODUCTION_READY";
  if (critical > 0 || high > 3 || score < 65) {
    status = "BLOCKED";
  } else if (score < 85 || high > 0) {
    status = "REQUIRES_REVIEW";
  }

  return {
    score,
    grade,
    status,
    breakdown: { critical, high, medium, low, info, total: findings.length }
  };
}

function scanProject(targetPath) {
  const resolvedTarget = path.resolve(targetPath);
  const startTime = Date.now();

  const isDirectory = fs.statSync(resolvedTarget).isDirectory();
  const filesToScan = isDirectory ? walkDirectory(resolvedTarget) : [resolvedTarget];
  const rootDir = isDirectory ? resolvedTarget : path.dirname(resolvedTarget);

  const allFindings = [];
  let totalLines = 0;

  for (const file of filesToScan) {
    const { findings, lineCount } = scanFile(file, rootDir, { force: !isDirectory });
    totalLines += lineCount;
    allFindings.push(...findings);
  }

  const durationMs = Date.now() - startTime;
  const metrics = calculateReadinessScore(allFindings);

  return {
    target: resolvedTarget,
    filesScanned: filesToScan.length,
    linesScanned: totalLines,
    durationMs,
    metrics,
    findings: allFindings
  };
}

module.exports = {
  scanProject,
  scanFile,
  walkDirectory,
  calculateReadinessScore,
  preprocessLines
};
