# CR-JS-001: Unsafe DOM HTML Injection (innerHTML / dangerouslySetInnerHTML)

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-JS-001` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-79: Cross-site Scripting (XSS)](https://cwe.mitre.org/data/definitions/79.html) |
| **Scanner Target** | JavaScript / TypeScript / React (`.js`, `.jsx`, `.ts`, `.tsx`) |

## Summary
Assigning raw strings to `.innerHTML` or `dangerouslySetInnerHTML` without `DOMPurify.sanitize(...)` introduces DOM-based XSS vulnerabilities.
