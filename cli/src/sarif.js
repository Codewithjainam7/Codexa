/**
 * OASIS SARIF v2.1.0 Formatter for Codexa CLI
 * Standard output format for GitHub Advanced Security and IDE extensions.
 */

const crypto = require("crypto");

function toSarifSeverity(severity) {
  switch (severity) {
    case "CRITICAL":
    case "HIGH":
      return "error";
    case "MEDIUM":
      return "warning";
    case "LOW":
    case "INFO":
    default:
      return "note";
  }
}

function generateSarif(scanResult) {
  const { findings, target } = scanResult;

  const rulesMap = new Map();
  for (const f of findings) {
    if (!rulesMap.has(f.ruleId)) {
      rulesMap.set(f.ruleId, {
        id: f.ruleId,
        name: f.title,
        shortDescription: { text: f.title },
        fullDescription: { text: f.description },
        help: { text: f.remediation },
        helpUri: `https://github.com/Codewithjainam7/Codexa/blob/main/docs/rules/${encodeURIComponent(f.ruleId)}.md`,
        properties: {
          category: f.category,
          severity: f.severity,
          cwe: [f.cwe]
        }
      });
    }
  }

  const rulesList = Array.from(rulesMap.values());
  const ruleIndexMap = new Map(rulesList.map((r, idx) => [r.id, idx]));

  const results = findings.map(f => {
    const entry = {
      ruleId: f.ruleId,
      ruleIndex: ruleIndexMap.get(f.ruleId) ?? 0,
      level: toSarifSeverity(f.severity),
      message: { text: `${f.title}: ${f.description}` },
      locations: [
        {
          physicalLocation: {
            artifactLocation: {
              uri: f.file.replace(/\\/g, "/")
            },
            region: {
              startLine: f.line,
              startColumn: 1,
              snippet: {
                text: f.snippet
              }
            }
          }
        }
      ]
    };

    if (Array.isArray(f.suppressions) && f.suppressions.length > 0) {
      entry.suppressions = f.suppressions;
    }

    if (f.provenance) {
      entry.properties = { provenance: f.provenance };
    }

    const lineHash = crypto
      .createHash("sha256")
      .update(`${f.ruleId || ""}:${(f.file || "").replace(/\\/g, "/")}:${f.line || 1}:${(f.snippet || "").trim()}`)
      .digest("hex")
      .slice(0, 16);
    entry.partialFingerprints = { primaryLocationLineHash: lineHash };

    return entry;
  });

  return {
    $schema: "https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "Codexa Static Analysis CLI",
            version: "3.6.1",
            informationUri: "https://github.com/Codewithjainam7/Codexa",
            rules: rulesList
          }
        },
        automationDetails: {
          id: "codexa/static-audit"
        },
        invocations: [
          {
            executionSuccessful: true
          }
        ],
        results
      }
    ]
  };
}

module.exports = {
  generateSarif
};
