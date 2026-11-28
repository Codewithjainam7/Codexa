# CR-GHA-002: Unpinned Third-Party GitHub Action (Mutable Tag)

| Attribute | Details |
|---|---|
| **Rule ID** | `CR-GHA-002` |
| **Category** | Security |
| **Severity** | High |
| **Confidence** | High |
| **CWE** | [CWE-829: Inclusion of Functionality from Untrusted Control Sphere](https://cwe.mitre.org/data/definitions/829.html) |
| **OWASP Top 10** | A08:2021 - Software and Data Integrity Failures |

---

## Description
Git tags and branch pointers (`@v2`, `@main`) in GitHub repositories are mutable. If a third-party GitHub Action maintainer account is compromised, an attacker can re-tag malicious commits to `@v2`, immediately executing arbitrary code inside downstream CI/CD pipelines with access to `GITHUB_TOKEN` and deployment secrets.

---

## Non-Compliant Code Example
```yaml
steps:
  - name: Third-party scanner
    uses: thirdparty-org/security-action@v2
```

---

## Compliant Solution
```yaml
steps:
  - name: Third-party scanner (SHA-pinned)
    uses: thirdparty-org/security-action@b4ffde65f46336ab88eb53be808477a3936bae11 # v2.1.4
```
