/**
 * Structural Multi-Line JS/TS Analyzer for Codexa CLI.
 * Evaluates balanced call expressions, template literal interpolation across lines,
 * and dynamic eval/Function sinks with comment/string awareness and zero third-party deps.
 */

function stripCommentsPreserveLines(code) {
  let out = "";
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    const next = i + 1 < code.length ? code[i + 1] : "";

    if (inLineComment) {
      if (ch === "\n") {
        inLineComment = false;
        out += "\n";
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i++;
      } else if (ch === "\n") {
        out += "\n";
      }
      continue;
    }

    if (!inSingle && !inDouble && !inTemplate) {
      if (ch === "/" && next === "/") {
        inLineComment = true;
        i++;
        continue;
      }
      if (ch === "/" && next === "*") {
        inBlockComment = true;
        i++;
        continue;
      }
    }

    if (ch === "\\" && (inSingle || inDouble || inTemplate)) {
      out += ch + next;
      i++;
      continue;
    }

    if (ch === "'" && !inDouble && !inTemplate) inSingle = !inSingle;
    else if (ch === '"' && !inSingle && !inTemplate) inDouble = !inDouble;
    else if (ch === "`" && !inSingle && !inDouble) inTemplate = !inTemplate;

    out += ch;
  }

  return out;
}

function lineNumberAt(text, offset) {
  let line = 1;
  for (let i = 0; i < offset && i < text.length; i++) {
    if (text[i] === "\n") line++;
  }
  return line;
}

/**
 * Analyzes multi-line JS/TS constructs (template SQL, interpolated child_process.exec, dynamic eval).
 * @param {string} rawCode Source file content
 * @param {string} relPath Relative path for findings
 * @returns {Array<Object>} Detected structural findings
 */
function analyzeJsTsStructure(rawCode, relPath) {
  const findings = [];
  if (!rawCode) return findings;

  const clean = stripCommentsPreserveLines(rawCode);
  const lines = rawCode.split(/\r?\n/);

  // 1. Multi-line template literal SQL interpolation into query/execute sinks
  const templateSqlSink = /\b(?:query|execute|raw)\s*\(\s*`([^`]*)`/gi;
  let m;
  while ((m = templateSqlSink.exec(clean)) !== null) {
    const body = m[1];
    if (/\b(?:SELECT|INSERT|UPDATE|DELETE)\b[\s\S]*\$\{[^}]+\}/i.test(body)) {
      const line = lineNumberAt(clean, m.index);
      findings.push({
        ruleId: "CR-SQL-001",
        title: "SQL Injection via Multi-Line Template Interpolation",
        category: "SECURITY",
        severity: "CRITICAL",
        cwe: "CWE-89",
        file: relPath,
        line,
        snippet: (lines[line - 1] || "").trim().slice(0, 120),
        description: "Multi-line SQL template literal interpolates dynamic ${...} expressions directly into a database query sink.",
        remediation: "Use parameterized bindings ($1, ?) instead of interpolating variables inside SQL template literals."
      });
    }
  }

  // 2. Dynamic eval() / new Function() with non-literal expression
  const evalCall = /(?<![.\w])(?:eval|new\s+Function)\s*\(\s*([^)'"`][^)]*)\)/g;
  while ((m = evalCall.exec(clean)) !== null) {
    const arg = m[1].trim();
    if (!arg || arg === '"use strict"' || arg === "'use strict'") continue;
    // Exempt static regex-free internal helper definitions if arg is a bare quoted string
    if (/^['"`][^$`]*['"`]$/.test(arg)) continue;
    const line = lineNumberAt(clean, m.index);
    findings.push({
      ruleId: "CR-CMD-001",
      title: "Dynamic Code Evaluation via eval() or Function()",
      category: "SECURITY",
      severity: "CRITICAL",
      cwe: "CWE-95",
      file: relPath,
      line,
      snippet: (lines[line - 1] || "").trim().slice(0, 120),
      description: "Evaluating dynamic expressions with eval() or new Function() enables arbitrary JavaScript execution.",
      remediation: "Replace dynamic eval/Function calls with JSON.parse() or declarative lookup maps."
    });
  }

  // 3. Multi-line child_process exec/execSync with template literal interpolation
  const templateExecSink = /\b(?:exec|execSync)\s*\(\s*`([^`]*)`/g;
  while ((m = templateExecSink.exec(clean)) !== null) {
    const body = m[1];
    if (/\$\{[^}]+\}/.test(body)) {
      const line = lineNumberAt(clean, m.index);
      findings.push({
        ruleId: "CR-CMD-001",
        title: "OS Command Injection via Multi-Line Template Interpolation",
        category: "SECURITY",
        severity: "CRITICAL",
        cwe: "CWE-78",
        file: relPath,
        line,
        snippet: (lines[line - 1] || "").trim().slice(0, 120),
        description: "Multi-line shell command template interpolates dynamic ${...} expressions directly into exec/execSync.",
        remediation: "Use execFileSync / spawnSync with an argument array and shell: false."
      });
    }
  }

  // 4. Multi-line dangerouslySetInnerHTML without DOMPurify.sanitize
  const sanitizedHtmlVars = new Set();
  const sanitizedAssignRe = /\b(?:const|let|var)\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(?:DOMPurify\.sanitize|sanitizeHtml)\s*\(/g;
  while ((m = sanitizedAssignRe.exec(clean)) !== null) {
    sanitizedHtmlVars.add(m[1]);
  }
  const innerHtmlSink = /dangerouslySetInnerHTML\s*=\s*\{\{([\s\S]*?)\}\}/g;
  while ((m = innerHtmlSink.exec(clean)) !== null) {
    const inner = m[1];
    const htmlPropMatch = inner.match(/__html\s*:\s*([a-zA-Z_][a-zA-Z0-9_]*)/);
    const isSanitizedVar = htmlPropMatch && sanitizedHtmlVars.has(htmlPropMatch[1]);
    if (inner.includes("__html") && !inner.includes("DOMPurify.sanitize") && !isSanitizedVar) {
      const line = lineNumberAt(clean, m.index);
      findings.push({
        ruleId: "CR-JS-001",
        title: "Unsafe DOM HTML Injection (dangerouslySetInnerHTML)",
        category: "SECURITY",
        severity: "HIGH",
        cwe: "CWE-79",
        file: relPath,
        line,
        snippet: (lines[line - 1] || "").trim().slice(0, 120),
        description: "Multi-line React dangerouslySetInnerHTML block omits DOMPurify.sanitize() verification.",
        remediation: "Wrap HTML payload in DOMPurify.sanitize(...) or render declarative JSX."
      });
    }
  }

  // 5. Intra-function multi-line template variable taint flow
  const taintedSqlTemplates = new Set();
  const taintedCmdTemplates = new Set();
  const assignTemplateRe = /\b(?:const|let|var)\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*`([^`]*)`/g;
  while ((m = assignTemplateRe.exec(clean)) !== null) {
    const varName = m[1];
    const body = m[2];
    if (/\b(?:SELECT|INSERT|UPDATE|DELETE)\b[\s\S]*\$\{[^}]+\}/i.test(body)) {
      taintedSqlTemplates.add(varName);
    } else if (/\$\{[^}]+\}/.test(body)) {
      taintedCmdTemplates.add(varName);
    }
  }

  if (taintedSqlTemplates.size > 0) {
    const sqlVarSink = /\b(?:query|execute|raw)\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:,|\))/g;
    while ((m = sqlVarSink.exec(clean)) !== null) {
      if (taintedSqlTemplates.has(m[1])) {
        const line = lineNumberAt(clean, m.index);
        findings.push({
          ruleId: "CR-SQL-001",
          title: "SQL Injection via Template Variable Flow",
          category: "SECURITY",
          severity: "CRITICAL",
          cwe: "CWE-89",
          file: relPath,
          line,
          snippet: (lines[line - 1] || "").trim().slice(0, 120),
          description: `Multi-line template variable '${m[1]}' flows into database query sink without parameterization.`,
          remediation: "Use parameterized bindings ($1, ?) instead of interpolating variables inside SQL templates."
        });
      }
    }
  }

  if (taintedCmdTemplates.size > 0) {
    const cmdVarSink = /\b(?:exec|execSync)\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:,|\))/g;
    while ((m = cmdVarSink.exec(clean)) !== null) {
      if (taintedCmdTemplates.has(m[1])) {
        const line = lineNumberAt(clean, m.index);
        findings.push({
          ruleId: "CR-CMD-001",
          title: "OS Command Injection via Template Variable Flow",
          category: "SECURITY",
          severity: "CRITICAL",
          cwe: "CWE-78",
          file: relPath,
          line,
          snippet: (lines[line - 1] || "").trim().slice(0, 120),
          description: `Interpolated command template variable '${m[1]}' flows into shell execution sink.`,
          remediation: "Use execFileSync / spawnSync with an argument array and shell: false."
        });
      }
    }
  }

  // 6. Intra-function taint flow for Open Redirect (res.redirect), SSRF (axios/fetch), ReDoS (new RegExp), & Prototype Pollution
  const taintedUserVars = new Set();
  const userInputAssignRe = /(?:^|[;\n])\s*(?:(?:const|let|var)\s+)?([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(?:[^;\n]*\breq\.(?:query|params|body)\b[^;\n]*|`[^`]*\$\{[^}]*req\.(?:query|params|body)[^}]*\}[^`]*`)/g;
  while ((m = userInputAssignRe.exec(clean)) !== null) {
    taintedUserVars.add(m[1]);
  }
  if (taintedUserVars.size > 0) {
    const redirectSinkRe = /\bres\.redirect\s*\(\s*(?:[^,)]*,\s*)?([a-zA-Z_][a-zA-Z0-9_]*)\s*\)/g;
    while ((m = redirectSinkRe.exec(clean)) !== null) {
      if (taintedUserVars.has(m[1])) {
        const line = lineNumberAt(clean, m.index);
        findings.push({
          ruleId: "CR-REDIRECT-001",
          title: "Open Redirect via Tainted Request Variable",
          category: "SECURITY",
          severity: "HIGH",
          cwe: "CWE-601",
          file: relPath,
          line,
          snippet: (lines[line - 1] || "").trim().slice(0, 120),
          description: `User-controlled variable '${m[1]}' flows into res.redirect() without allowlist validation.`,
          remediation: "Validate redirect targets against an explicit allowlist of relative paths or trusted hosts."
        });
      }
    }
    const ssrfSinkRe = /\b(?:fetch|axios\.(?:get|post|put|delete|request))\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:,|\))/g;
    while ((m = ssrfSinkRe.exec(clean)) !== null) {
      if (taintedUserVars.has(m[1])) {
        const line = lineNumberAt(clean, m.index);
        findings.push({
          ruleId: "CR-SSRF-003",
          title: "SSRF via Tainted Request URL Variable",
          category: "SECURITY",
          severity: "HIGH",
          cwe: "CWE-918",
          file: relPath,
          line,
          snippet: (lines[line - 1] || "").trim().slice(0, 120),
          description: `User-controlled URL variable '${m[1]}' flows into outbound HTTP client call.`,
          remediation: "Enforce hostname allowlisting and block private/link-local IP ranges before fetching."
        });
      }
    }
    const regexSinkRe = /\bnew\s+RegExp\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:,|\))/g;
    while ((m = regexSinkRe.exec(clean)) !== null) {
      if (taintedUserVars.has(m[1])) {
        const line = lineNumberAt(clean, m.index);
        findings.push({
          ruleId: "CR-REDOS-001",
          title: "Dynamic RegExp Construction from User Input (ReDoS)",
          category: "SECURITY",
          severity: "HIGH",
          cwe: "CWE-1333",
          file: relPath,
          line,
          snippet: (lines[line - 1] || "").trim().slice(0, 120),
          description: `User-controlled variable '${m[1]}' flows into new RegExp(), enabling catastrophic backtracking DoS.`,
          remediation: "Escape regex metacharacters or use literal/precompiled patterns."
        });
      }
    }
  }

  const protoAssignRe = /\b(?:Object\.assign|_\.merge|lodash\.merge|deepMerge)\s*\([^,)]+,\s*req\.body\b/g;
  while ((m = protoAssignRe.exec(clean)) !== null) {
    const line = lineNumberAt(clean, m.index);
    findings.push({
      ruleId: "CR-PROTO-001",
      title: "Prototype Pollution via Unvalidated req.body Merge",
      category: "SECURITY",
      severity: "HIGH",
      cwe: "CWE-1321",
      file: relPath,
      line,
      snippet: (lines[line - 1] || "").trim().slice(0, 120),
      description: "Merging raw req.body directly into an object allows __proto__ or constructor pollution.",
      remediation: "Pick explicit allowlisted fields or validate payload schema before merging."
    });
  }

  return findings;
}

module.exports = {
  analyzeJsTsStructure,
  stripCommentsPreserveLines
};
