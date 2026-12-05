# CR-IAC-013: Hardcoded Secret Baked Into Dockerfile ENV or ARG

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-IAC-013` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-798: Use of Hard-coded Credentials](https://cwe.mitre.org/data/definitions/798.html) |
| **OWASP Mapping** | A07:2021 – Identification and Authentication Failures |
| **Scanner Target** | Containerfiles (`Dockerfile`, `*.dockerfile`) |

---

## 1. Vulnerability Summary
Embedding default secret values in `Dockerfile` `ENV` or `ARG` directives leaves plaintext credentials inside immutable image layers and `docker history`.

## 2. Secure Alternative
Inject runtime credentials via environment orchestrators or BuildKit `--mount=type=secret`.
