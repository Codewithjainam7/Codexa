# CR-IAC-012: Unverified Remote Script Execution in Dockerfile

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-IAC-012` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-494: Download of Code Without Integrity Check](https://cwe.mitre.org/data/definitions/494.html) |
| **OWASP Mapping** | A08:2021 – Software and Data Integrity Failures |
| **Scanner Target** | Container definitions (`Dockerfile`, `*.dockerfile`) |

---

## 1. Vulnerability Summary
Piping `curl` or `wget` directly into `sh` or `bash` executes remote payloads before verifying cryptographic integrity or completion, exposing builds to upstream compromises and truncated scripts.

---

## 2. Secure Alternative
Download installer scripts to a local path, validate their expected SHA-256 digest with `sha256sum -c`, and execute them explicitly afterward.
