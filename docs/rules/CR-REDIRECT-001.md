# CR-REDIRECT-001: Unvalidated Open Redirect in Controller or Servlet

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-REDIRECT-001` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-601: URL Redirection to Untrusted Site ('Open Redirect')](https://cwe.mitre.org/data/definitions/601.html) |

## Summary
Constructing `redirect:` view names or calling `sendRedirect(target)` with unvalidated inputs enables phishing redirects off a trusted domain.
