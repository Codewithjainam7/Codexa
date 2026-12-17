const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

/**
 * CycloneDX v1.5 Software Bill of Materials (SBOM) JSON Generator.
 * Conforms to OWASP CycloneDX v1.5 specification.
 */
class CycloneDxSbomGenerator {
  constructor(projectDir = process.cwd()) {
    this.projectDir = projectDir;
  }

  /**
   * Generates a CycloneDX v1.5 SBOM JSON structure.
   *
   * @param {Object} metadata Root application metadata
   * @param {Array} dependencies Array of discovered dependencies
   * @param {Array} findings Optional security findings to correlate
   * @returns {Object} CycloneDX v1.5 JSON Document
   */
  generateSbom(metadata = {}, dependencies = [], findings = []) {
    const serialNumber = `urn:uuid:${crypto.randomUUID()}`;
    const timestamp = new Date().toISOString();

    const components = dependencies.map((dep) => {
      const purl = dep.purl || (dep.group 
        ? `pkg:maven/${dep.group}/${dep.name}@${dep.version || "latest"}`
        : `pkg:npm/${dep.name}@${dep.version || "latest"}`);

      const comp = {
        type: "library",
        "bom-ref": purl,
        name: dep.name,
        version: dep.version || "1.0.0",
        purl,
        scope: dep.dev ? "optional" : "required"
      };

      if (dep.license) {
        comp.licenses = [
          {
            license: {
              id: dep.license
            }
          }
        ];
      }

      return comp;
    });

    const vulnerabilities = findings
      .filter((f) => f.ruleId === "CR-DEP-001" || f.cve)
      .map((f) => ({
        "bom-ref": `vuln-${crypto.randomUUID()}`,
        id: f.cve || f.title || "VULN-UNKNOWN",
        source: {
          name: "Codexa Vulnerability Intelligence",
          url: "https://codexa.dev/advisories"
        },
        ratings: [
          {
            severity: (f.severity || "info").toLowerCase()
          }
        ],
        description: f.description || f.title,
        recommendation: f.remediation,
        affects: [
          {
            ref: f.purl || `pkg:npm/${f.package || "unknown"}`
          }
        ]
      }));

    return {
      bomFormat: "CycloneDX",
      specVersion: "1.5",
      serialNumber,
      version: 1,
      metadata: {
        timestamp,
        tools: [
          {
            vendor: "Codexa AI",
            name: "Codexa Security Scanner",
            version: "3.6.1"
          }
        ],
        component: {
          type: "application",
          name: metadata.name || "application",
          version: metadata.version || "1.0.0"
        }
      },
      components,
      vulnerabilities
    };
  }

  /**
   * Generates SBOM from package.json in projectDir.
   */
  generateFromPackageJson() {
    const pkgPath = path.join(this.projectDir, "package.json");
    if (!fs.existsSync(pkgPath)) {
      throw new Error(`package.json not found in ${this.projectDir}`);
    }

    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    const deps = [];

    const runtimeDeps = pkg.dependencies || {};
    for (const [name, version] of Object.entries(runtimeDeps)) {
      deps.push({
        name,
        version: version.replace(/[\^~>=<]/g, ""),
        dev: false
      });
    }

    const devDeps = pkg.devDependencies || {};
    for (const [name, version] of Object.entries(devDeps)) {
      deps.push({
        name,
        version: version.replace(/[\^~>=<]/g, ""),
        dev: true
      });
    }

    return this.generateSbom({ name: pkg.name, version: pkg.version }, deps);
  }

  /**
   * Generates CycloneDX SBOM entries from a Python requirements.txt file.
   */
  generateFromRequirementsTxt(projectName = path.basename(this.projectDir)) {
    const reqPath = path.join(this.projectDir, "requirements.txt");
    if (!fs.existsSync(reqPath)) {
      throw new Error(`requirements.txt not found in ${this.projectDir}`);
    }

    const lines = fs.readFileSync(reqPath, "utf-8").split(/\r?\n/);
    const deps = [];
    for (const rawLine of lines) {
      const line = rawLine.split("#")[0].trim();
      if (!line || line.startsWith("-")) continue;
      const match = line.match(/^([A-Za-z0-9_.\-\[\]]+)\s*(?:==|>=|<=|~=|!=|>|<)?\s*([A-Za-z0-9_.\-+*]+)?/);
      if (match) {
        const name = match[1].replace(/\[.*\]$/, "");
        const version = match[2] || "unknown";
        deps.push({
          name,
          version,
          purl: `pkg:pypi/${encodeURIComponent(name)}@${encodeURIComponent(version)}`,
          dev: false
        });
      }
    }

    return this.generateSbom({ name: projectName, version: "1.0.0" }, deps);
  }

  /**
   * Generates CycloneDX SBOM entries from a Maven pom.xml file.
   */
  generateFromPomXml(projectName = path.basename(this.projectDir)) {
    const pomPath = path.join(this.projectDir, "pom.xml");
    if (!fs.existsSync(pomPath)) {
      throw new Error(`pom.xml not found in ${this.projectDir}`);
    }

    const xml = fs.readFileSync(pomPath, "utf-8");
    const deps = [];
    const depBlockRe = /<dependency>\s*([\s\S]*?)<\/dependency>/gi;
    let m;
    while ((m = depBlockRe.exec(xml)) !== null) {
      const block = m[1];
      const groupId = block.match(/<groupId>\s*([^<\s]+)\s*<\/groupId>/i)?.[1];
      const artifactId = block.match(/<artifactId>\s*([^<\s]+)\s*<\/artifactId>/i)?.[1];
      const version = block.match(/<version>\s*([^<\s]+)\s*<\/version>/i)?.[1] || "managed";
      const scope = block.match(/<scope>\s*([^<\s]+)\s*<\/scope>/i)?.[1] || "";
      if (groupId && artifactId) {
        deps.push({
          name: `${groupId}:${artifactId}`,
          version,
          purl: `pkg:maven/${encodeURIComponent(groupId)}/${encodeURIComponent(artifactId)}@${encodeURIComponent(version)}`,
          dev: scope === "test"
        });
      }
    }

    return this.generateSbom({ name: projectName, version: "1.0.0" }, deps);
  }
}

module.exports = {
  CycloneDxSbomGenerator
};
