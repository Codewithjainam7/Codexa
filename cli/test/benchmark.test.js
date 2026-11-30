const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const { scanProject, scanFile } = require("../src/scanner");

const FIXTURES_DIR = path.resolve(__dirname, "../../fixtures");

test("Benchmark: codexa-demo-secure yields 0 false positives and A+ grade", () => {
  const res = scanProject(path.join(FIXTURES_DIR, "codexa-demo-secure"));
  assert.strictEqual(res.findings.length, 0, `Expected 0 FPs, got: ${JSON.stringify(res.findings)}`);
  assert.strictEqual(res.metrics.score, 100);
  assert.strictEqual(res.metrics.grade, "A+");
});

test("Benchmark: codexa-demo-vulnerable catches SQLi, CMDi, Hardcoded Secret, Weak Crypto, Auth, Empty Catch", () => {
  const res = scanProject(path.join(FIXTURES_DIR, "codexa-demo-vulnerable"));
  const rules = new Set(res.findings.map(f => f.ruleId));
  for (const expected of ["CR-SQL-001", "CR-CMD-001", "CR-SECRET-001", "CR-CRYPTO-001", "CR-AUTH-001", "CR-QUAL-006"]) {
    assert(rules.has(expected), `Expected ${expected} in vulnerable demo findings, got: ${[...rules].join(", ")}`);
  }
});

test("Benchmark: All 9 scenario fixtures achieve 100% precision (0 FPs on safe) and 100% recall on vulnerable", () => {
  const scenarios = [
    { dir: "csharp-xxe-injection", vuln: "VulnerableXml.cs", safe: "SafeXml.cs", rule: "CR-XXE-001" },
    { dir: "dockerfile-root-user", vuln: "Dockerfile.vulnerable", safe: "Dockerfile.safe", rule: "CR-IAC-001" },
    { dir: "go-path-traversal", vuln: "vulnerable.go", safe: "safe.go", rule: "CR-PATH-001" },
    { dir: "java-sqli-prevention", vuln: "VulnerableRepo.java", safe: "SafeRepo.java", rule: "CR-SQL-001" },
    { dir: "k8s-privileged-pod", vuln: "vulnerable.yaml", safe: "safe.yaml", rule: "CR-IAC-003" },
    { dir: "node-prototype-pollution", vuln: "vulnerable.js", safe: "safe.js", rule: "CR-PROTO-001" },
    { dir: "python-deserialization", vuln: "vulnerable.py", safe: "safe.py", rule: "CR-DESER-002" },
    { dir: "rust-unsafe-blocks", vuln: "vulnerable.rs", safe: "safe.rs", rule: "CR-RUST-001" },
    { dir: "terraform-s3-public-access", vuln: "vulnerable.tf", safe: "safe.tf", rule: "CR-IAC-008" }
  ];

  for (const s of scenarios) {
    const dir = path.join(FIXTURES_DIR, "scenarios", s.dir);
    const vulnRes = scanFile(path.join(dir, s.vuln), dir, { force: true });
    const safeRes = scanFile(path.join(dir, s.safe), dir, { force: true });

    assert(
      vulnRes.findings.some(f => f.ruleId === s.rule),
      `Scenario ${s.dir}: expected ${s.rule} on ${s.vuln}, got: ${JSON.stringify(vulnRes.findings)}`
    );
    assert.strictEqual(
      safeRes.findings.length,
      0,
      `Scenario ${s.dir}: expected 0 FPs on ${s.safe}, got: ${JSON.stringify(safeRes.findings)}`
    );
  }
});
