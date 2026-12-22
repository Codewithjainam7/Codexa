# CR-COOKIE-001: Insecure Cookie Configuration (HttpOnly / Secure Disabled)

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-COOKIE-001` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-614: Sensitive Cookie in HTTPS Session Without 'Secure' Attribute](https://cwe.mitre.org/data/definitions/614.html) |

## Summary
Explicitly disabling `HttpOnly` or `Secure` exposes session cookies to script exfiltration or plaintext network interception.
