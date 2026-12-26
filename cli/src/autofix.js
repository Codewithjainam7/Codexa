/**
 * Codexa CLI In-Place Deterministic Autofix Engine.
 */

const fs = require("node:fs");

function applyAutofix(filePath, finding) {
  if (!fs.existsSync(filePath)) return false;
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split(/\r?\n/);
  const targetIndex = finding.line - 1;

  if (targetIndex < 0 || targetIndex >= lines.length) return false;

  let line = lines[targetIndex];
  let modified = false;

  // 1. Math.random() in token context
  if (finding.ruleId === "CR-RAND-001" && line.includes("Math.random()")) {
    line = line.replace(/Math\.random\(\)/g, "crypto.randomBytes(16).toString('hex')");
    modified = true;
  }

  // 2. Disabled verify in JWT
  if (finding.ruleId === "CR-JWT-001" && /verify\s*:\s*false/i.test(line)) {
    line = line.replace(/verify\s*:\s*false/ig, "verify: true");
    modified = true;
  }

  // 3. Permissive CORS
  if (finding.ruleId === "CR-CORS-001" && line.includes("'*'")) {
    line = line.replace(/'\*'/g, "process.env.ALLOWED_ORIGIN || 'https://app.codexa.io'");
    modified = true;
  }

  // 4. Weak MD5 hash algorithm
  if ((finding.ruleId === "CR-CRYPTO-001" || finding.ruleId === "CR-SEC-009") && /['"]md5['"]/i.test(line)) {
    line = line.replace(/['"]md5['"]/ig, "'sha256'");
    modified = true;
  }

  // 5. Insecure HTTP Transfer-Encoding header manipulation
  if (finding.ruleId === "CR-HTTP-001" && /setHeader\s*\(\s*['"]Transfer-Encoding['"]/i.test(line)) {
    line = `// [Codexa Autofix] Removed unsafe manual Transfer-Encoding header`;
    modified = true;
  }

  // 6. Kubernetes privileged/hostNetwork flags
  if (finding.ruleId === "CR-K8S-003" && /\b(hostNetwork|hostPID|hostIPC)\s*:\s*true\b/i.test(line)) {
    line = line.replace(/:\s*true\b/i, ": false");
    modified = true;
  }
  if (finding.ruleId === "CR-IAC-003" && /\b(privileged|allowPrivilegeEscalation)\s*:\s*true\b/i.test(line)) {
    line = line.replace(/:\s*true\b/i, ": false");
    modified = true;
  }

  // 7. Spring Boot Actuator wildcard exposure
  if (finding.ruleId === "CR-ACTUATOR-001" && /exposure\.include\s*=\s*\*/i.test(line)) {
    line = line.replace(/=\s*\*.*$/, "=health,info");
    modified = true;
  }

  // 8. Terraform unencrypted EBS & Kubernetes automount token
  if (finding.ruleId === "CR-TF-002" && /\bencrypted\s*=\s*false\b/i.test(line)) {
    line = line.replace(/=\s*false\b/i, "= true");
    modified = true;
  }
  if (finding.ruleId === "CR-K8S-006" && /\bautomountServiceAccountToken\s*:\s*true\b/i.test(line)) {
    line = line.replace(/:\s*true\b/i, ": false");
    modified = true;
  }
  if (finding.ruleId === "CR-COOKIE-001" && /\bset(?:HttpOnly|Secure)\s*\(\s*false\s*\)/i.test(line)) {
    line = line.replace(/\b(set(?:HttpOnly|Secure)\s*\(\s*)false(\s*\))/gi, "$1true$2");
    modified = true;
  }
  if (finding.ruleId === "CR-JS-001" && /\.innerHTML\s*=/.test(line)) {
    line = line.replace(/\.innerHTML(\s*=)/, ".textContent$1");
    modified = true;
  }
  if (finding.ruleId === "CR-DESER-003" && /\byaml\.load\s*\(/i.test(line)) {
    line = line.replace(/\byaml\.load\s*\(/i, "yaml.safe_load(");
    modified = true;
  }
  if (finding.ruleId === "CR-CORS-003" && /\bcredentials\s*:\s*true\b/i.test(line)) {
    line = line.replace(/\b(credentials\s*:\s*)true\b/i, "$1false");
    modified = true;
  }

  if (modified) {
    lines[targetIndex] = line;
    fs.writeFileSync(filePath, lines.join("\n"), "utf8");
    return true;
  }

  return false;
}

module.exports = {
  applyAutofix
};
