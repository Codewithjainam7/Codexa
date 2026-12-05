# CR-PY-001: Python Dynamic Code Execution via eval() or exec()

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-PY-001` |
| **Category** | `SECURITY` |
| **Default Severity** | `CRITICAL` |
| **CWE Mapping** | [CWE-95: Improper Neutralization of Directives in Dynamically Evaluated Code](https://cwe.mitre.org/data/definitions/95.html) |
| **OWASP Mapping** | A03:2021 – Injection |
| **Scanner Target** | Python modules (`.py`) |

---

## 1. Vulnerability Summary
Calling `eval()` or `exec()` on dynamic or untrusted expressions allows arbitrary Python code execution.

## 2. Secure Alternative
Use `ast.literal_eval()` or `json.loads()` for safe structured parsing.
