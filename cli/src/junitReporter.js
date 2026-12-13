/**
 * JUnit XML Report Generator for Codexa CLI
 * Produces CI-compatible JUnit XML test suites consumed by Jenkins, GitLab CI, and CircleCI.
 */

function escapeXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Converts a scanProject() result into a JUnit XML string.
 * Each finding maps to a failing <testcase> grouped under the Codexa Security Audit suite.
 */
function generateJunitReport(scanResult) {
  const target = scanResult?.target || ".";
  const findings = Array.isArray(scanResult?.findings) ? scanResult.findings : [];
  const durationSec = ((scanResult?.metrics?.scanDurationMs || 0) / 1000).toFixed(3);
  const filesScanned = scanResult?.metrics?.filesScanned || 0;
  const totalTests = Math.max(filesScanned, findings.length, 1);

  const lines = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<testsuites name="Codexa Static Analysis" tests="${totalTests}" failures="${findings.length}" time="${durationSec}">`,
    `  <testsuite name="Codexa Audit (${escapeXml(target)})" tests="${totalTests}" failures="${findings.length}" errors="0" skipped="0" time="${durationSec}">`
  ];

  if (findings.length === 0) {
    lines.push(`    <testcase classname="codexa.audit" name="security-readiness-gate" time="${durationSec}" />`);
  } else {
    for (const f of findings) {
      const classname = `codexa.${(f.ruleId || "UNKNOWN").toLowerCase()}`;
      const name = `${f.file || "unknown"}:${f.line || 1} - ${f.title || f.ruleId}`;
      const message = `${f.severity || "MEDIUM"}: ${f.description || f.title}`;
      const body = `Rule: ${f.ruleId}\nSeverity: ${f.severity}\nCWE: ${f.cwe || "N/A"}\nFile: ${f.file}:${f.line}\nSnippet: ${f.snippet || ""}\nRemediation: ${f.remediation || ""}`;
      lines.push(`    <testcase classname="${escapeXml(classname)}" name="${escapeXml(name)}" time="0.001">`);
      lines.push(`      <failure message="${escapeXml(message)}" type="${escapeXml(f.severity || "MEDIUM")}">${escapeXml(body)}</failure>`);
      lines.push(`    </testcase>`);
    }
  }

  const score = scanResult?.metrics?.score ?? 100;
  const grade = scanResult?.metrics?.grade ?? "A+";
  lines.push(`    <system-out>${escapeXml(`Files: ${filesScanned}, Findings: ${findings.length}, Score: ${score}/100 (${grade})`)}</system-out>`);
  lines.push(`  </testsuite>`);
  lines.push(`</testsuites>`);
  return lines.join("\n") + "\n";
}

module.exports = {
  generateJunitReport
};
