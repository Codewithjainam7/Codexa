const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { scanProject, scanFile } = require("../src/scanner");
const { analyzeJsTsStructure } = require("../src/jsAstAnalyzer");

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

test("Structural JS/TS Analyzer & Extended Cloud/Runtime Rules + CLI --rule Filter", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-bench2-"));

  // Multi-line SQL template interpolation + dynamic eval
  const multiLineJs = [
    "async function fetchUser(db, id) {",
    "  return db.query(`",
    "    SELECT * FROM users",
    "    WHERE id = '${id}'",
    "  `);",
    "}",
    "function runExpr(expr) {",
    "  return eval(expr);",
    "}"
  ].join("\n");
  const astHits = analyzeJsTsStructure(multiLineJs, "userRepo.js");
  assert(astHits.some(h => h.ruleId === "CR-SQL-001"), "Expected multi-line template SQLi");
  assert(astHits.some(h => h.ruleId === "CR-CMD-001"), "Expected dynamic eval() detection");

  fs.writeFileSync(path.join(tmpDir, "pod.yaml"), "seccompProfile:\n  type: Unconfined\n");
  fs.writeFileSync(path.join(tmpDir, "rds.tf"), "publicly_accessible = true\n");
  fs.writeFileSync(path.join(tmpDir, "SecurityConfig.java"), "http.csrf(c -> c.disable());\n");
  fs.writeFileSync(path.join(tmpDir, "calc.py"), "def run(x):\n    return eval(x)\n");
  fs.writeFileSync(path.join(tmpDir, "Dockerfile"), "FROM alpine:3.19\nENV DB_PASSWORD=demoDbPass991\n");

  const scanRes = scanProject(tmpDir);
  const rules = new Set(scanRes.findings.map(f => f.ruleId));
  for (const r of ["CR-K8S-004", "CR-TF-001", "CR-SPRING-001", "CR-PY-001", "CR-IAC-013"]) {
    assert(rules.has(r), `Expected ${r}, got: ${[...rules].join(", ")}`);
  }

  // CLI --rule filter test
  const cliOut = execFileSync(process.execPath, [
    path.resolve(__dirname, "../bin/codexa.js"),
    "scan", tmpDir, "--rule", "CR-TF-001", "--format", "json"
  ], { encoding: "utf8" });
  const parsed = JSON.parse(cliOut);
  assert.strictEqual(parsed.findings.length, 1);
  assert.strictEqual(parsed.findings[0].ruleId, "CR-TF-001");

  // Multi-line execSync template interpolation & CR-SQL-002 / CR-CRYPTO-003
  const multiExec = "const { execSync } = require('child_process');\nexecSync(`\n  tar -czf ${archiveName}\n`);\n";
  const execHits = analyzeJsTsStructure(multiExec, "pack.js");
  assert(execHits.some(h => h.ruleId === "CR-CMD-001"), "Expected multi-line template execSync CR-CMD-001");

  fs.writeFileSync(path.join(tmpDir, "JdbcRepo.java"), "jdbcTemplate.queryForList(\"SELECT * FROM t WHERE a = '\" + x + \"'\");\n");
  fs.writeFileSync(path.join(tmpDir, "JwtSvc.java"), "String t = Jwts.builder().setSubject(\"u\").compact();\n");
  const extraRes = scanProject(tmpDir);
  const extraIds = new Set(extraRes.findings.map(f => f.ruleId));
  assert(extraIds.has("CR-SQL-002"), "Expected CR-SQL-002");
  assert(extraIds.has("CR-CRYPTO-003"), "Expected CR-CRYPTO-003");

  // Extended v3.6.4 rules + multi-line dangerouslySetInnerHTML AST detection
  const jsxUnsafe = "export const Card = ({html}) => (\n  <div\n    dangerouslySetInnerHTML={{\n      __html: html\n    }}\n  />\n);\n";
  const jsxHits = analyzeJsTsStructure(jsxUnsafe, "Card.jsx");
  assert(jsxHits.some(h => h.ruleId === "CR-JS-001"), "Expected multi-line dangerouslySetInnerHTML CR-JS-001");

  fs.writeFileSync(path.join(tmpDir, "sa.yaml"), "automountServiceAccountToken: true\n");
  fs.writeFileSync(path.join(tmpDir, "ebs.tf"), "encrypted = false\n");
  fs.writeFileSync(path.join(tmpDir, "Temp.java"), "File.createTempFile(\"a\", \".tmp\");\n");
  fs.writeFileSync(path.join(tmpDir, "exec.py"), "subprocess.run(cmd, shell=True)\n");
  const v364Res = scanProject(tmpDir);
  const v364Ids = new Set(v364Res.findings.map(f => f.ruleId));
  for (const r of ["CR-K8S-006", "CR-TF-002", "CR-JAVA-001", "CR-PY-002"]) {
    assert(v364Ids.has(r), `Expected ${r}, got: ${[...v364Ids].join(", ")}`);
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("v3.6.5 Multi-Language Variable Taint & Extended Rule Coverage", () => {
  const { analyzeJsTsStructure } = require("../src/jsAstAnalyzer");
  const { scanProject } = require("../src/scanner");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-v365-bench-"));

  // JS/TS intra-function template variable taint
  const jsTainted = "function run(id, cmd) {\n  const q = `SELECT * FROM users WHERE id = ${id}`;\n  db.query(q);\n  const c = `sh -c ${cmd}`;\n  exec(c);\n}\n";
  const jsHits = analyzeJsTsStructure(jsTainted, "service.js");
  assert(jsHits.some(h => h.ruleId === "CR-SQL-001"), "Expected JS template variable SQLi");
  assert(jsHits.some(h => h.ruleId === "CR-CMD-001"), "Expected JS template variable exec");

  // Python f-string & Go fmt.Sprintf variable taint + Go sh -c exec + v3.6.5 rules
  fs.writeFileSync(path.join(tmpDir, "repo.py"), "def find(uid):\n    q = f\"SELECT * FROM users WHERE id = {uid}\"\n    cursor.execute(q)\n");
  fs.writeFileSync(path.join(tmpDir, "repo.go"), "package main\nfunc q(id string, cmd string) {\n  stmt := fmt.Sprintf(\"SELECT * FROM u WHERE id = %s\", id)\n  db.Query(stmt)\n  exec.Command(\"sh\", \"-c\", cmd)\n}\n");
  fs.writeFileSync(path.join(tmpDir, "RedirectCtrl.java"), "response.sendRedirect(request.getParameter(\"next\"));\n");
  fs.writeFileSync(path.join(tmpDir, "ReflectUtil.java"), "Class.forName(request.getParameter(\"cls\"));\n");
  fs.writeFileSync(path.join(tmpDir, "CookieCfg.java"), "cookie.setHttpOnly(false);\n");
  fs.writeFileSync(path.join(tmpDir, "ingress.tf"), "ingress {\n  from_port = 22\n  to_port = 22\n  cidr_blocks = [\"0.0.0.0/0\"]\n}\n");
  fs.writeFileSync(path.join(tmpDir, "gql.js"), "const server = new ApolloServer({ allowBatchedHttpRequests: true });\n");

  const res = scanProject(tmpDir);
  const ids = new Set(res.findings.map(f => f.ruleId));
  for (const r of ["CR-SQL-001", "CR-CMD-001", "CR-REDIRECT-001", "CR-REFLECT-001", "CR-COOKIE-001", "CR-TF-003", "CR-GRAPHQL-002"]) {
    assert(ids.has(r), `Expected ${r}, got: ${[...ids].join(", ")}`);
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("v3.6.6 DOMPurify Variable Exemption, SSRF/Redirect Taint & SpEL/ZipSlip/Docker Rules", () => {
  const { analyzeJsTsStructure } = require("../src/jsAstAnalyzer");
  const { scanProject } = require("../src/scanner");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-v366-bench-"));

  const safeJsx = "const clean = DOMPurify.sanitize(raw);\nexport const Safe = () => <div dangerouslySetInnerHTML={{ __html: clean }} />;\n";
  assert.strictEqual(analyzeJsTsStructure(safeJsx, "Safe.jsx").filter(h => h.ruleId === "CR-JS-001").length, 0);

  const taintJs = "function go(req, res) {\n  const dest = req.query.next;\n  res.redirect(dest);\n  const target = req.body.url;\n  fetch(target);\n}\n";
  const taintHits = analyzeJsTsStructure(taintJs, "routes.js");
  assert(taintHits.some(h => h.ruleId === "CR-REDIRECT-001"), "Expected CR-REDIRECT-001 variable taint");
  assert(taintHits.some(h => h.ruleId === "CR-SSRF-003"), "Expected CR-SSRF-003 variable taint");

  fs.writeFileSync(path.join(tmpDir, "cors.js"), "app.use(cors({\n  origin: '*',\n  credentials: true\n}));\n");
  fs.writeFileSync(path.join(tmpDir, "load.py"), "obj = yaml.load(payload)\n");
  fs.writeFileSync(path.join(tmpDir, "SpelSvc.java"), "parser.parseExpression(userExpr);\n");
  fs.writeFileSync(path.join(tmpDir, "Unzip.java"), "ZipEntry entry = zis.getNextEntry();\nnew File(dest, entry.getName());\n");
  fs.writeFileSync(path.join(tmpDir, "Dockerfile"), "FROM node:20-alpine\nCMD [\"node\", \"app.js\"]\n");

  const res = scanProject(tmpDir);
  const ids = new Set(res.findings.map(f => f.ruleId));
  for (const r of ["CR-CORS-003", "CR-DESER-003", "CR-SPEL-001", "CR-ZIP-001", "CR-DOCKER-002"]) {
    assert(ids.has(r), `Expected ${r}, got: ${[...ids].join(", ")}`);
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("v3.6.7 Reassignment Taint, ReDoS/Proto JS AST, Python/Go SSRF/Path Taint & LDAP/XPath Rules", () => {
  const { analyzeJsTsStructure } = require("../src/jsAstAnalyzer");
  const { scanProject } = require("../src/scanner");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codexa-v367-bench-"));

  const jsCode = "function handle(req, res) {\n  let rx;\n  rx = req.query.pat;\n  new RegExp(rx);\n  Object.assign({}, req.body);\n}\n";
  const jsHits = analyzeJsTsStructure(jsCode, "handler.js");
  assert(jsHits.some(h => h.ruleId === "CR-REDOS-001"), "Expected CR-REDOS-001 reassignment taint");
  assert(jsHits.some(h => h.ruleId === "CR-PROTO-001"), "Expected CR-PROTO-001 req.body merge");

  fs.writeFileSync(path.join(tmpDir, "client.py"), "def fetch(h, p):\n    u = f\"https://{h}/data\"\n    requests.get(u)\n    fp = f\"/var/data/{p}\"\n    open(fp)\n");
  fs.writeFileSync(path.join(tmpDir, "DirSvc.java"), "DirContext ctx;\nctx.search(\"ou=people\", \"(uid=\" + user + \")\", null);\nxpath.evaluate(\"//user[@id='\" + user + \"']\", doc);\n");

  const res = scanProject(tmpDir);
  const ids = new Set(res.findings.map(f => f.ruleId));
  for (const r of ["CR-SEC-004", "CR-PATH-001", "CR-LDAP-001", "CR-XPATH-001"]) {
    assert(ids.has(r), `Expected ${r}, got: ${[...ids].join(", ")}`);
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
