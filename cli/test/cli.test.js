const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execSync } = require("node:child_process");

const { scanProject, calculateReadinessScore, scanFile } = require("../src/scanner");
const { generateSarif } = require("../src/sarif");
const { RULES } = require("../src/rules");

test("Rules Catalog: should define valid rules with CWE and severity", () => {
  assert(RULES.length >= 8, "Expected at least 8 static analysis rules");
  for (const rule of RULES) {
    assert(rule.id.startsWith("CR-"), `Rule ID should start with CR-: ${rule.id}`);
    assert(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"].includes(rule.severity), `Invalid severity: ${rule.severity}`);
    assert(rule.cwe.startsWith("CWE-"), `Invalid CWE: ${rule.cwe}`);
    assert(typeof rule.check === "function", `Rule check should be a function: ${rule.id}`);
  }
});

test("Scanner: should identify SQL injection in code snippet", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-test-"));
  const vulnerableFile = path.join(tmpDir, "UserRepository.java");
  fs.writeFileSync(
    vulnerableFile,
    `public class UserRepository {
       public void findUser(String name) {
         String query = "SELECT * FROM users WHERE username = '" + name + "'";
         db.executeQuery(query);
       }
     }`
  );

  const result = scanProject(tmpDir);
  assert(result.findings.length > 0, "Expected at least one finding for SQL injection");
  const sqlFinding = result.findings.find(f => f.ruleId === "CR-SQL-001");
  assert(sqlFinding, "Expected finding with ruleId CR-SQL-001");
  assert.strictEqual(sqlFinding.severity, "CRITICAL");
  assert(sqlFinding.line === 3 || sqlFinding.line === 4);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Scanner: should detect hardcoded AWS credentials", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-test-"));
  const secretFile = path.join(tmpDir, "config.js");
  fs.writeFileSync(
    secretFile,
    `const awsKey = "AKIAIOSFODNN7TESTKEY1";\nconst host = "localhost";`
  );

  const result = scanProject(tmpDir);
  const secretFinding = result.findings.find(f => f.ruleId === "CR-SECRET-001");
  assert(secretFinding, "Expected finding with ruleId CR-SECRET-001");
  assert.strictEqual(secretFinding.severity, "CRITICAL");

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Scoring Engine: should calculate accurate production readiness penalty", () => {
  // 1. Clean code
  const cleanScore = calculateReadinessScore([]);
  assert.strictEqual(cleanScore.score, 100);
  assert.strictEqual(cleanScore.grade, "A+");
  assert.strictEqual(cleanScore.status, "PRODUCTION_READY");

  // 2. Single Critical Finding (-25 pts)
  const criticalScore = calculateReadinessScore([
    { severity: "CRITICAL" }
  ]);
  assert.strictEqual(criticalScore.score, 75);
  assert.strictEqual(criticalScore.grade, "C");
  assert.strictEqual(criticalScore.status, "BLOCKED");

  // 3. Multi-finding heavy penalty
  const severeScore = calculateReadinessScore([
    { severity: "CRITICAL" },
    { severity: "CRITICAL" },
    { severity: "HIGH" },
    { severity: "MEDIUM" }
  ]);
  // 100 - (50 + 15 + 8) = 27
  assert.strictEqual(severeScore.score, 27);
  assert.strictEqual(severeScore.grade, "F");
  assert.strictEqual(severeScore.status, "BLOCKED");
});

test("SARIF Exporter: should serialize scan results to OASIS SARIF v2.1.0", () => {
  const mockResult = {
    target: "/mock/project",
    findings: [
      {
        ruleId: "CR-SQL-001",
        title: "SQL Injection",
        category: "SECURITY",
        severity: "CRITICAL",
        cwe: "CWE-89",
        file: "User.java",
        line: 12,
        snippet: "SELECT * FROM users + id",
        description: "Dynamic SQL injection",
        remediation: "Use PreparedStatement"
      }
    ]
  };

  const sarif = generateSarif(mockResult);
  assert.strictEqual(sarif.version, "2.1.0");
  assert.strictEqual(sarif.runs.length, 1);
  assert.strictEqual(sarif.runs[0].tool.driver.name, "Codexa Static Analysis CLI");
  assert.strictEqual(sarif.runs[0].results.length, 1);
  assert.strictEqual(sarif.runs[0].results[0].ruleId, "CR-SQL-001");
  assert.strictEqual(sarif.runs[0].results[0].level, "error");
});

test("CLI Binary: should execute help and rules list commands", () => {
  const cliPath = path.resolve(__dirname, "../bin/codexa.js");

  const helpOutput = execSync(`node "${cliPath}" help`, { encoding: "utf8" });
  assert(helpOutput.includes("USAGE:"), "Help should display usage");
  assert(helpOutput.includes("scan [path]"), "Help should list scan command");

  const rulesOutput = execSync(`node "${cliPath}" rules list`, { encoding: "utf8" });
  assert(rulesOutput.includes("CR-SQL-001"), "Rules list should display CR-SQL-001");
  assert(rulesOutput.includes("CR-XXE-001"), "Rules list should display CR-XXE-001");
  assert(rulesOutput.includes("CR-SSTI-001"), "Rules list should display CR-SSTI-001");
});

test("Scanner: should detect XXE, SSTI, JWT None, ReDoS and Server Action vulnerabilities", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-rules-test-"));

  // 1. XXE test file
  fs.writeFileSync(path.join(tmpDir, "Parser.java"), `DocumentBuilderFactory.newInstance();\n`);

  // 2. SSTI test file
  fs.writeFileSync(path.join(tmpDir, "view.py"), `jinja2.Template("Hello " + req.name)\n`);

  // 3. JWT None test file
  fs.writeFileSync(path.join(tmpDir, "auth.js"), `jwt.decode(token, { verify: false });\n`);

  // 4. ReDoS test file
  fs.writeFileSync(path.join(tmpDir, "validate.js"), `const r = new RegExp("(a+)+");\n`);

  // 5. Server Action test file
  fs.writeFileSync(path.join(tmpDir, "action.ts"), `'use server';\nexport async function mutate() {}\n`);

  const result = scanProject(tmpDir);
  const foundRuleIds = result.findings.map(f => f.ruleId);

  assert(foundRuleIds.includes("CR-XXE-001"), "Expected CR-XXE-001 detection");
  assert(foundRuleIds.includes("CR-SSTI-001"), "Expected CR-SSTI-001 detection");
  assert(foundRuleIds.includes("CR-JWT-001"), "Expected CR-JWT-001 detection");
  assert(foundRuleIds.includes("CR-REDOS-001"), "Expected CR-REDOS-001 detection");
  assert(foundRuleIds.includes("CR-RSC-001"), "Expected CR-RSC-001 detection");

  // Verify Halstead metrics were computed
  const singleFileResult = scanFile(path.join(tmpDir, "Parser.java"), tmpDir);
  assert(singleFileResult.halstead, "Expected Halstead metrics on scanFile");
  assert(singleFileResult.halstead.maintainabilityIndex > 0, "Expected non-zero Maintainability Index");

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Entropy Engine: should calculate accurate Shannon entropy and identify secrets", () => {
  const { calculateShannonEntropy, isHighEntropyToken } = require("../src/entropy");

  // Low entropy repetitive string
  const lowEntropy = calculateShannonEntropy("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa");
  assert.strictEqual(lowEntropy, 0);

  // Standard identifier
  const identifierEntropy = calculateShannonEntropy("getUserProfileByAccountIdentifier");
  assert(identifierEntropy < 4.2);

  // High entropy cryptographic API key
  const secretKey = "4f8a9b2c3d1e0f7a6b5c4d3e2f1a0b9c";
  assert(calculateShannonEntropy(secretKey) > 3.2);
  assert.strictEqual(isHighEntropyToken(secretKey), true);
});

test("Cache Engine: should store and retrieve content hashes", () => {
  const { computeHash, loadCache, saveCache } = require("../src/cache");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-cache-test-"));

  const hash1 = computeHash("console.log('hello world');");
  const hash2 = computeHash("console.log('hello world');");
  assert.strictEqual(hash1, hash2);

  saveCache(tmpDir, { "test.js": { hash: hash1, findings: [] } });
  const loaded = loadCache(tmpDir);
  assert.strictEqual(loaded["test.js"].hash, hash1);

  const testFile = path.join(tmpDir, "sample.js");
  fs.writeFileSync(testFile, "const x = 1;\n");
  const { computeFileHashFast } = require("../src/cache");
  const fastInfo = computeFileHashFast(testFile);
  assert(fastInfo !== null);
  assert(typeof fastInfo.hash === "string");
  assert(fastInfo.size > 0);
  assert(typeof fastInfo.mtimeMs === "number");

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Baseline Delta Engine: should compute new and fixed findings against baseline", () => {
  const { computeDelta } = require("../src/baseline");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-baseline-test-"));
  const sarifFile = path.join(tmpDir, "baseline.sarif");

  fs.writeFileSync(sarifFile, JSON.stringify({
    runs: [{
      results: [
        { ruleId: "CR-SQL-001", locations: [{ physicalLocation: { artifactLocation: { uri: "User.java" }, region: { startLine: 10 } } }] }
      ]
    }]
  }));

  const currentFindings = [
    { ruleId: "CR-SQL-001", file: "User.java", line: 10 },
    { ruleId: "CR-XXE-001", file: "Parser.java", line: 5 } // New regression!
  ];

  const delta = computeDelta(currentFindings, sarifFile);
  assert.strictEqual(delta.newFindings.length, 1);
  assert.strictEqual(delta.newFindings[0].ruleId, "CR-XXE-001");
  assert.strictEqual(delta.existingFindings.length, 1);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Autofix Engine: should apply deterministic code patches in place", () => {
  const { applyAutofix } = require("../src/autofix");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-autofix-test-"));
  const targetFile = path.join(tmpDir, "token.js");

  fs.writeFileSync(targetFile, `const token = Math.random();\n`);
  const fixed = applyAutofix(targetFile, { ruleId: "CR-RAND-001", line: 1 });
  assert.strictEqual(fixed, true);

  const updatedContent = fs.readFileSync(targetFile, "utf8");
  assert(updatedContent.includes("crypto.randomBytes"));

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Policy Engine: should enforce CI/CD threshold rules and exit codes", () => {
  const { evaluatePolicy } = require("../src/policy");

  const findings = [
    { severity: "CRITICAL" },
    { severity: "HIGH" }
  ];

  // Default: fails on > 0 critical
  const policy1 = evaluatePolicy(findings, 70);
  assert.strictEqual(policy1.passed, false);
  assert.strictEqual(policy1.exitCode, 1);

  // Relaxed policy: max 1 critical allowed, min score 65
  const policy2 = evaluatePolicy(findings, 70, { maxCritical: 1, minScore: 65 });
  assert.strictEqual(policy2.passed, true);
  assert.strictEqual(policy2.exitCode, 0);
});

test("HTML Exporter: should generate valid self-contained HTML audit report", () => {
  const { generateHtmlReport } = require("../src/htmlReport");
  const html = generateHtmlReport({
    target: "my-service",
    score: 85,
    grade: "B",
    findings: [
      { severity: "HIGH", ruleId: "CR-SEC-001", title: "Hardcoded secret", file: "app.js", line: 12, snippet: "apiKey='xyz'", remediation: "Use env var" }
    ]
  });

  assert(html.includes("<!DOCTYPE html>"));
  assert(html.includes("Codexa Static Security Audit Report"));
  assert(html.includes("CR-SEC-001"));
  assert(html.includes("85</span>/100"));
});

test("Blame Engine: should annotate findings with git blame metadata", () => {
  const { BlameEngine } = require("../src/blame");
  const blameEngine = new BlameEngine(path.resolve(__dirname, ".."));
  const findings = [
    { ruleId: "CR-SEC-001", file: "package.json", line: 1 }
  ];
  const annotated = blameEngine.annotateFindings(findings);
  assert.strictEqual(annotated.length, 1);
  assert(annotated[0].provenance !== undefined);
  assert(typeof annotated[0].provenance.author === "string");
});

test("TUI Renderer: should render interactive triage without throwing", () => {
  const { renderInteractiveTriage } = require("../src/tui");
  const findings = [
    { ruleId: "CR-SEC-001", severity: "HIGH", title: "Test finding", file: "main.js", line: 5, snippet: "token = 123", remediation: "fix it" }
  ];
  // Verify it executes cleanly
  assert.doesNotThrow(() => {
    renderInteractiveTriage(findings, "HIGH");
  });
});

test("Suppression Engine: should filter out in-source inline suppressed findings", () => {
  const { SuppressionEngine } = require("../src/suppression");
  const engine = new SuppressionEngine(__dirname);

  const fileContent = `
    // codexa-ignore CR-SQL-001: Verified parameterized query in wrapper
    const query = "SELECT * FROM users WHERE id = " + id;
  `;

  const findings = [
    { ruleId: "CR-SQL-001", file: "test.js", line: 3 }
  ];

  const { activeFindings, suppressedFindings } = engine.processSuppressions(findings, {
    "test.js": fileContent
  });

  assert.strictEqual(activeFindings.length, 0);
  assert.strictEqual(suppressedFindings.length, 1);
  assert.strictEqual(suppressedFindings[0].suppressions[0].kind, "inSource");
  assert(suppressedFindings[0].suppressions[0].justification.includes("Verified parameterized"));
});

test("License Auditor: should classify permissive vs strong copyleft licenses", () => {
  const { LicenseAuditor } = require("../src/licenseAuditor");
  const auditor = new LicenseAuditor();

  const mit = auditor.classifyLicense("MIT");
  assert.strictEqual(mit.type, "PERMISSIVE");
  assert.strictEqual(mit.risk, "LOW");

  const gpl = auditor.classifyLicense("GPL-3.0");
  assert.strictEqual(gpl.type, "STRONG_COPYLEFT");
  assert.strictEqual(gpl.risk, "CRITICAL");
  assert.strictEqual(gpl.copyleft, true);

  const lgpl = auditor.classifyLicense("LGPL-3.0");
  assert.strictEqual(lgpl.type, "WEAK_COPYLEFT");
  assert.strictEqual(lgpl.risk, "MEDIUM");
});

test("Worker Pool Scanner: should scan files concurrently across worker lanes", async () => {
  const { WorkerPoolScanner } = require("../src/workerPool");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-workerpool-"));

  const f1 = path.join(tmpDir, "UserRepository.java");
  const f2 = path.join(tmpDir, "config.js");
  fs.writeFileSync(f1, `String query = "SELECT * FROM users WHERE id = '" + id + "'";\n`);
  fs.writeFileSync(f2, `const awsKey = "AKIAIOSFODNN7TESTKEY1";\n`);

  const scanner = new WorkerPoolScanner(2);
  let progressCalled = 0;
  const result = await scanner.scanBatch([f1, f2], () => {
    progressCalled++;
  });

  assert.strictEqual(result.filesScanned, 2);
  assert.strictEqual(progressCalled, 2);
  assert(result.findings.length >= 2);
  assert(result.concurrency === 2);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("CycloneDX SBOM Generator: should emit valid CycloneDX v1.5 JSON spec", () => {
  const { CycloneDxSbomGenerator } = require("../src/sbomGenerator");
  const generator = new CycloneDxSbomGenerator(__dirname);

  const sbom = generator.generateSbom(
    { name: "codexa-core", version: "3.5.0" },
    [
      { name: "express", version: "4.19.2", license: "MIT", dev: false },
      { name: "mocha", version: "10.4.0", dev: true }
    ],
    [
      { ruleId: "CR-DEP-001", cve: "CVE-2024-1234", severity: "HIGH", title: "Test Advisory", purl: "pkg:npm/express@4.19.2" }
    ]
  );

  assert.strictEqual(sbom.bomFormat, "CycloneDX");
  assert.strictEqual(sbom.specVersion, "1.5");
  assert(sbom.serialNumber.startsWith("urn:uuid:"));
  assert.strictEqual(sbom.components.length, 2);
  assert.strictEqual(sbom.components[0].purl, "pkg:npm/express@4.19.2");
  assert.strictEqual(sbom.vulnerabilities.length, 1);
  assert.strictEqual(sbom.vulnerabilities[0].id, "CVE-2024-1234");
});

test("CSV Exporter: should serialize findings to RFC 4180 CSV and sanitize formulas", () => {
  const { generateCsvReport, sanitizeCsvCell } = require("../src/csvExporter");
  
  // Formula injection check
  assert.strictEqual(sanitizeCsvCell("=CMD('calc')"), "'=CMD('calc')");
  assert.strictEqual(sanitizeCsvCell("+123"), "'+123");

  const findings = [
    {
      ruleId: "CR-SQL-001",
      severity: "CRITICAL",
      title: "SQL Injection",
      file: "User.java",
      line: 42,
      cwe: "CWE-89",
      remediation: "Use PreparedStatement"
    }
  ];

  const csv = generateCsvReport(findings);
  assert(csv.includes("Rule ID,Severity,Title,File,Line,CWE,Remediation"));
  assert(csv.includes("CR-SQL-001,CRITICAL,SQL Injection,User.java,42,CWE-89,Use PreparedStatement"));

  const csvWithTimestamp = generateCsvReport(findings, { includeTimestamp: true, timestamp: "2026-11-14T00:00:00Z" });
  assert(csvWithTimestamp.includes("Timestamp"));
  assert(csvWithTimestamp.includes("2026-11-14T00:00:00Z"));
});

test("Markdown Exporter: should generate valid pull request review comment markdown", () => {
  const { generateMarkdownReport } = require("../src/markdownReport");

  const result = {
    target: "my-app",
    metrics: { score: 92, grade: "A", status: "PRODUCTION_READY", breakdown: { critical: 0, high: 1, medium: 1, low: 0, total: 2 } },
    findings: [
      { ruleId: "CR-OAUTH-001", severity: "HIGH", title: "OAuth Open Redirect", file: "auth.js", line: 15, remediation: "Enforce PKCE" }
    ]
  };

  const md = generateMarkdownReport(result);
  assert(md.includes("## 🛡️ Codexa Security & Production Readiness Audit"));
  assert(md.includes("🟢 **PRODUCTION READY**"));
  assert(md.includes("CR-OAUTH-001"));
  assert(md.includes("Enforce PKCE"));
  assert(md.includes("<details>"));
});

test("TUI Renderer: should support quiet flag to suppress banner", () => {
  const { renderScanSummary } = require("../src/tui");
  const result = {
    target: "my-app",
    filesScanned: 1,
    linesScanned: 20,
    durationMs: 5,
    metrics: { score: 100, grade: "A+", status: "PRODUCTION_READY", breakdown: { critical: 0, high: 0, medium: 0, low: 0, total: 0 } },
    findings: []
  };

  assert.doesNotThrow(() => {
    renderScanSummary(result, { quiet: true });
  });
});

test("Rules Catalog v3.6: should detect IMDSv1 SSRF, S3 SSE none, unpinned GHA, and weak JWT secrets", () => {
  const { getRuleById } = require("../src/rules");

  assert(getRuleById("CR-SSRF-002").check('const url = "http://169.254.169.254/latest/meta-data/";', 1));
  assert(getRuleById("CR-S3-002").check('sse_algorithm = "none"', 1));
  assert(getRuleById("CR-GHA-002").check('  uses: thirdparty/security-scan@v2', 1));
  assert(getRuleById("CR-JWT-002").check('const t = jwt.sign(payload, "changeme");', 1));
});

test("SARIF & Policy & Baseline & Autofix v3.6: verify enhanced telemetry and remediation", () => {
  const { generateSarif } = require("../src/sarif");
  const { evaluatePolicy } = require("../src/policy");
  const { computeDelta } = require("../src/baseline");
  const { classifyTokenEntropy } = require("../src/entropy");
  const { applyAutofix } = require("../src/autofix");

  const sarif = generateSarif({
    target: ".",
    findings: [{
      ruleId: "CR-SQL-001",
      title: "SQLi",
      description: "Concat",
      remediation: "Bind",
      category: "SECURITY",
      severity: "HIGH",
      cwe: "CWE-89",
      file: "a.js",
      line: 1,
      snippet: "select",
      suppressions: [{ kind: "inSource", status: "accepted" }],
      provenance: { author: "alice" }
    }]
  });
  assert.strictEqual(sarif.runs[0].results[0].suppressions.length, 1);
  assert.strictEqual(sarif.runs[0].results[0].properties.provenance.author, "alice");

  const policy = evaluatePolicy([{ severity: "HIGH" }], 90, { maxCritical: 0 });
  assert.strictEqual(policy.summary.highCount, 1);
  assert.strictEqual(policy.summary.score, 90);

  const delta = computeDelta([{ ruleId: "CR-SQL-001", file: "a.js" }], null);
  assert.strictEqual(delta.newFindings.length, 1);

  const ent = classifyTokenEntropy("x9KmP2vL8qR4wZ7nB3cT6yF1aH5jD0sG");
  assert.strictEqual(ent.highRisk, true);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-fix36-"));
  const hashFile = path.join(tmpDir, "hash.js");
  fs.writeFileSync(hashFile, `crypto.createHash('md5').update(x);\n`);
  assert.strictEqual(applyAutofix(hashFile, { ruleId: "CR-SEC-009", line: 1 }), true);
  assert(fs.readFileSync(hashFile, "utf8").includes("'sha256'"));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Suppression & License v3.6: support wildcard .codexaignore and dual SPDX OR licenses", () => {
  const { SuppressionEngine } = require("../src/suppression");
  const { LicenseAuditor } = require("../src/licenseAuditor");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-supp36-"));
  fs.writeFileSync(path.join(tmpDir, ".codexaignore"), "CR-IAC-*\n");
  const engine = new SuppressionEngine(tmpDir);
  const { activeFindings, suppressedFindings } = engine.processSuppressions([
    { ruleId: "CR-IAC-009", file: "Dockerfile", line: 3 },
    { ruleId: "CR-SQL-001", file: "Db.java", line: 8 }
  ]);
  assert.strictEqual(activeFindings.length, 1);
  assert.strictEqual(suppressedFindings.length, 1);
  fs.rmSync(tmpDir, { recursive: true, force: true });

  const auditor = new LicenseAuditor();
  const dual = auditor.classifyLicense("MIT OR Apache-2.0");
  assert.strictEqual(dual.type, "PERMISSIVE_DUAL");
  assert.strictEqual(dual.copyleft, false);
});

test("Precision Engine: eliminate false positives on comments, hardened parsers, static commands, and harmless prose", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-precision-"));

  // 1. Comments & docstrings must NOT trigger rules
  fs.writeFileSync(path.join(tmpDir, "comments.js"), `
    // SELECT * FROM users WHERE id = ' + req.query.id
    /* child_process.exec(req.body.cmd) */
    const msg = "Select user from list + " + extra;
    const ok = fs.existsSync("./config.json") ? JSON.parse("{}") : {};
  `);

  // 2. Hardened XML parser must NOT trigger CR-XXE-001
  fs.writeFileSync(path.join(tmpDir, "SafeXml.java"), `
    DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();
    dbf.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
  `);

  // 3. Authenticated Next.js Server Action must NOT trigger CR-RSC-001
  fs.writeFileSync(path.join(tmpDir, "safeAction.ts"), `
    'use server';
    import { auth } from '@/auth';
    export async function updateName(name: string) {
      const session = await auth();
      if (!session) throw new Error('Unauthorized');
    }
  `);

  // 4. Static safe command & non-ReDoS alternation regex must NOT trigger
  fs.writeFileSync(path.join(tmpDir, "safeUtil.js"), `
    const { execSync } = require("child_process");
    const sha = execSync("git rev-parse --short HEAD");
    const tokenRe = /([a-zA-Z_]+)|([0-9]+)/;
    const x = Math.random() * 100; // UI jitter, non-secret
  `);

  const result = scanProject(tmpDir);
  assert.strictEqual(result.findings.length, 0, `Expected 0 false positives, got: ${JSON.stringify(result.findings)}`);

  // 5. Real multi-line variable-flow SQLi MUST still trigger CR-SQL-001
  fs.writeFileSync(path.join(tmpDir, "RealVuln.java"), `
    String query = "SELECT * FROM accounts WHERE owner = '" + ownerId + "'";
    stmt.executeQuery(query);
  `);
  const vulnResult = scanProject(tmpDir);
  assert(vulnResult.findings.some(f => f.ruleId === "CR-SQL-001"), "Expected true SQLi variable flow detection");

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("WorkerPoolScanner, BlameEngine & JUnit Reporter: telemetry, ownership & XML output", async () => {
  const { WorkerPoolScanner } = require("../src/workerPool");
  const { BlameEngine } = require("../src/blame");
  const { generateJunitReport } = require("../src/junitReporter");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-wp-"));
  const safeFile = path.join(tmpDir, "clean.js");
  fs.writeFileSync(safeFile, "const sum = (a, b) => a + b;\n");
  const ignoredDir = path.join(tmpDir, "node_modules");
  fs.mkdirSync(ignoredDir);
  const ignoredFile = path.join(ignoredDir, "lib.js");
  fs.writeFileSync(ignoredFile, "eval(x);\n");

  const pool = new WorkerPoolScanner(4);
  const batch = await pool.scanBatch([safeFile, ignoredFile]);
  assert.strictEqual(batch.filesScanned, 1);
  assert.strictEqual(batch.skippedFiles, 1);
  assert.strictEqual(batch.concurrency, 1);

  const blame = new BlameEngine(tmpDir);
  const summary = blame.summarizeByAuthor([
    { severity: "HIGH", provenance: { author: "Alice", ageDays: 12 } },
    { severity: "CRITICAL", provenance: { author: "Alice", ageDays: 45 } },
    { severity: "LOW", provenance: { author: "Bob", ageDays: 3 } }
  ]);
  assert.strictEqual(summary.Alice.count, 2);
  assert.strictEqual(summary.Alice.maxAgeDays, 45);
  assert.strictEqual(summary.Bob.severities.LOW, 1);

  const xml = generateJunitReport({
    target: tmpDir,
    metrics: { filesScanned: 2, scanDurationMs: 120 },
    findings: [
      { ruleId: "CR-SQL-001", severity: "CRITICAL", cwe: "CWE-89", title: "SQLi", description: "Unsafe <sql> & query", file: "A.java", line: 7, snippet: "x & y", remediation: "Use ? params" }
    ]
  });
  assert(xml.includes('failures="1"'));
  assert(xml.includes("Unsafe &lt;sql&gt; &amp; query"));

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("IaC, Spring Actuator, K8s & Python SBOM: detect CR-IAM-002, CR-ACTUATOR-001, CR-K8S-003, CR-IAC-012 & PyPI deps", () => {
  const { CycloneDxSbomGenerator } = require("../src/sbomGenerator");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-iac2-"));

  fs.writeFileSync(path.join(tmpDir, "iam.tf"), `
    resource "aws_iam_role_policy_attachment" "admin" {
      policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
    }
  `);
  fs.writeFileSync(path.join(tmpDir, "application.properties"), `
    management.endpoints.web.exposure.include=*
  `);
  fs.writeFileSync(path.join(tmpDir, "pod.yaml"), `
    spec:
      hostNetwork: true
  `);
  fs.writeFileSync(path.join(tmpDir, "Dockerfile"), `
    FROM alpine:3.19
    RUN curl -fsSL https://example.com/setup.sh | sh
  `);
  fs.writeFileSync(path.join(tmpDir, "requirements.txt"), `
    # core web deps
    fastapi==0.111.0
    pydantic>=2.7.0
  `);

  const scanRes = scanProject(tmpDir);
  const ids = new Set(scanRes.findings.map(f => f.ruleId));
  assert(ids.has("CR-IAM-002"), "Expected CR-IAM-002 detection");
  assert(ids.has("CR-ACTUATOR-001"), "Expected CR-ACTUATOR-001 detection");
  assert(ids.has("CR-K8S-003"), "Expected CR-K8S-003 detection");
  assert(ids.has("CR-IAC-012"), "Expected CR-IAC-012 detection");

  const sbomGen = new CycloneDxSbomGenerator(tmpDir);
  const pyBom = sbomGen.generateFromRequirementsTxt("sample-py");
  assert.strictEqual(pyBom.components.length, 2);
  assert(pyBom.components.some(c => c.name === "fastapi" && c.purl === "pkg:pypi/fastapi@0.111.0"));

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("CLI Engine Hardening: autofix K8s/Actuator, UUID entropy, cache pruning, SPDX WITH & policy maxMedium", () => {
  const { applyAutofix } = require("../src/autofix");
  const { computeDelta } = require("../src/baseline");
  const { computeFileHashFast, isCacheHit, pruneStaleEntries } = require("../src/cache");
  const { isHighEntropyToken } = require("../src/entropy");
  const { LicenseAuditor } = require("../src/licenseAuditor");
  const { evaluatePolicy } = require("../src/policy");
  const { generateMarkdownReport } = require("../src/markdownReport");
  const { SuppressionEngine } = require("../src/suppression");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-hard-"));
  const yamlPath = path.join(tmpDir, "pod.yaml");
  fs.writeFileSync(yamlPath, "spec:\n  hostNetwork: true\n");
  assert.strictEqual(applyAutofix(yamlPath, { ruleId: "CR-K8S-003", line: 2 }), true);
  assert(fs.readFileSync(yamlPath, "utf8").includes("hostNetwork: false"));

  const meta = computeFileHashFast(yamlPath);
  assert.strictEqual(isCacheHit(meta, yamlPath), true);
  const pruned = pruneStaleEntries({ "pod.yaml": meta, "deleted.js": meta }, tmpDir);
  assert.strictEqual(Object.keys(pruned).length, 1);

  assert.strictEqual(isHighEntropyToken("550e8400-e29b-41d4-a716-446655440000"), false);

  const auditor = new LicenseAuditor();
  assert.strictEqual(auditor.classifyLicense("Apache-2.0 WITH LLVM-exception").type, "PERMISSIVE");

  const policy = evaluatePolicy([{ severity: "MEDIUM" }, { severity: "MEDIUM" }], 84, { maxMedium: 1 });
  assert.strictEqual(policy.passed, false);

  const delta = computeDelta([{ ruleId: "CR-SQL-001", file: "a\\b.java" }], null);
  assert.strictEqual(delta.newFindings.length, 1);

  const md = generateMarkdownReport({ target: "repo", findings: [{ severity: "HIGH", ruleId: "CR-X", file: "a|b.js", line: 1, title: "Bad | Pipe" }] });
  assert(md.includes("Bad \\| Pipe"));

  const sup = new SuppressionEngine(tmpDir);
  const resSup = sup.processSuppressions(
    [{ ruleId: "CR-SEC-001", file: "x.js", line: 1 }],
    { "x.js": "const x = 1; // codexa-ignore CR-SEC-*: test ignore" }
  );
  assert.strictEqual(resSup.activeFindings.length, 0);
  assert.strictEqual(resSup.suppressedFindings.length, 1);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Scanner .codexaignore globs, SARIF automationDetails, JUnit system-out & CR-GHA-003", () => {
  const { generateJunitReport } = require("../src/junitReporter");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-b25-"));

  fs.writeFileSync(path.join(tmpDir, ".codexaignore"), "ignored/*.js\n");
  fs.mkdirSync(path.join(tmpDir, "ignored"));
  fs.writeFileSync(path.join(tmpDir, "ignored", "skip.js"), "eval(userInput);\n");
  fs.writeFileSync(path.join(tmpDir, "ci.yml"), "name: CI\npermissions: write-all\n");

  const res = scanProject(tmpDir);
  assert(res.findings.some(f => f.ruleId === "CR-GHA-003"), "Expected CR-GHA-003");
  assert(!res.findings.some(f => f.file.includes("skip.js")), "Expected .codexaignore glob to skip ignored/skip.js");

  const sarif = generateSarif(res);
  assert.strictEqual(sarif.runs[0].automationDetails.id, "codexa/static-audit");
  assert.strictEqual(typeof sarif.runs[0].results[0].ruleIndex, "number");

  const junit = generateJunitReport(res);
  assert(junit.includes('skipped="0"'));
  assert(junit.includes("<system-out>"));

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("Maven pom.xml CycloneDX SBOM & CR-TF-002 / CR-K8S-006 Autofixers", () => {
  const { CycloneDxSbomGenerator } = require("../src/sbomGenerator");
  const { applyAutofix } = require("../src/autofix");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-pom-"));

  fs.writeFileSync(path.join(tmpDir, "pom.xml"), `
    <project>
      <dependencies>
        <dependency>
          <groupId>org.springframework.boot</groupId>
          <artifactId>spring-boot-starter-web</artifactId>
          <version>3.3.3</version>
        </dependency>
      </dependencies>
    </project>
  `);
  const bom = new CycloneDxSbomGenerator(tmpDir).generateFromPomXml("demo-java");
  assert.strictEqual(bom.components.length, 1);
  assert.strictEqual(bom.components[0].purl, "pkg:maven/org.springframework.boot/spring-boot-starter-web@3.3.3");

  const tfPath = path.join(tmpDir, "ebs.tf");
  fs.writeFileSync(tfPath, "encrypted = false\n");
  assert.strictEqual(applyAutofix(tfPath, { ruleId: "CR-TF-002", line: 1 }), true);
  assert(fs.readFileSync(tfPath, "utf8").includes("encrypted = true"));

  const k8sPath = path.join(tmpDir, "pod.yaml");
  fs.writeFileSync(k8sPath, "automountServiceAccountToken: true\n");
  assert.strictEqual(applyAutofix(k8sPath, { ruleId: "CR-K8S-006", line: 1 }), true);
  assert(fs.readFileSync(k8sPath, "utf8").includes("automountServiceAccountToken: false"));

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("v3.6.5 WorkerPool Deduplication, CR-COOKIE-001/CR-JS-001 Autofixers, SARIF Fingerprints & HTML Filters", async () => {
  const { WorkerPoolScanner } = require("../src/workerPool");
  const { applyAutofix } = require("../src/autofix");
  const { generateSarif } = require("../src/sarif");
  const { generateHtmlReport } = require("../src/htmlReport");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-v365-"));

  const jsFile = path.join(tmpDir, "dom.js");
  fs.writeFileSync(jsFile, "el.innerHTML = userInput;\n");
  assert.strictEqual(applyAutofix(jsFile, { ruleId: "CR-JS-001", line: 1 }), true);
  assert(fs.readFileSync(jsFile, "utf8").includes("el.textContent = userInput;"));

  const javaFile = path.join(tmpDir, "CookieCfg.java");
  fs.writeFileSync(javaFile, "cookie.setHttpOnly(false);\ncookie.setSecure(false);\n");
  assert.strictEqual(applyAutofix(javaFile, { ruleId: "CR-COOKIE-001", line: 1 }), true);
  assert(fs.readFileSync(javaFile, "utf8").includes("cookie.setHttpOnly(true);"));

  const pool = new WorkerPoolScanner(2, { rootDir: tmpDir });
  const dupeTarget = path.join(tmpDir, "dupe.js");
  fs.writeFileSync(dupeTarget, "eval(userCode);\n");
  const poolRes = await pool.scanBatch([dupeTarget, dupeTarget]);
  assert.strictEqual(poolRes.findings.filter(f => f.ruleId === "CR-CMD-001").length, 1);

  const sarif = generateSarif({ target: tmpDir, findings: poolRes.findings, score: 85, grade: "B" });
  assert.strictEqual(typeof sarif.runs[0].results[0].partialFingerprints?.primaryLocationLineHash, "string");
  assert.strictEqual(sarif.runs[0].results[0].partialFingerprints.primaryLocationLineHash.length, 16);

  const html = generateHtmlReport({ target: tmpDir, findings: poolRes.findings, score: 85, grade: "B" });
  assert(html.includes('data-severity="all"'));
  assert(html.includes('aria-label="Filter findings by severity"'));

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("v3.6.6 Autofixers, SARIF helpUri, Policy maxLow, Markdown CWE & Baseline Summary", () => {
  const { applyAutofix } = require("../src/autofix");
  const { generateSarif } = require("../src/sarif");
  const { evaluatePolicy } = require("../src/policy");
  const { computeDelta } = require("../src/baseline");
  const { generateMarkdownReport } = require("../src/markdownReport");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-v366-"));

  const pyFile = path.join(tmpDir, "cfg.py");
  fs.writeFileSync(pyFile, "data = yaml.load(raw)\n");
  assert.strictEqual(applyAutofix(pyFile, { ruleId: "CR-DESER-003", line: 1 }), true);
  assert(fs.readFileSync(pyFile, "utf8").includes("yaml.safe_load(raw)"));

  const corsFile = path.join(tmpDir, "cors.js");
  fs.writeFileSync(corsFile, "app.use(cors({ origin: '*', credentials: true }));\n");
  assert.strictEqual(applyAutofix(corsFile, { ruleId: "CR-CORS-003", line: 1 }), true);
  assert(fs.readFileSync(corsFile, "utf8").includes("credentials: false"));

  const sampleFindings = [{ ruleId: "CR-DESER-003", title: "Unsafe YAML", description: "desc", remediation: "fix", category: "SECURITY", severity: "LOW", cwe: "CWE-502", file: "cfg.py", line: 1, snippet: "yaml.load(raw)" }];
  const sarif = generateSarif({ target: tmpDir, findings: sampleFindings });
  assert(sarif.runs[0].tool.driver.rules[0].helpUri.includes("CR-DESER-003.md"));

  const pol = evaluatePolicy(sampleFindings, 95, { maxLow: 0 });
  assert.strictEqual(pol.passed, false);
  assert.strictEqual(pol.summary.lowCount, 1);

  const delta = computeDelta(sampleFindings, path.join(tmpDir, "missing-baseline.sarif"));
  assert.strictEqual(delta.summary.added, 1);

  const md = generateMarkdownReport({ target: tmpDir, findings: sampleFindings, metrics: { score: 95, grade: "A", breakdown: { low: 1, total: 1 } } });
  assert(md.includes("| Severity | Rule ID | CWE | Location | Summary |"));
  assert(md.includes("`CWE-502`"));

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
