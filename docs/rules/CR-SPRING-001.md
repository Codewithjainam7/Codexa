# CR-SPRING-001: Spring Security CSRF Protection Disabled in Stateful Context

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-SPRING-001` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-352: Cross-Site Request Forgery (CSRF)](https://cwe.mitre.org/data/definitions/352.html) |
| **OWASP Mapping** | A01:2021 – Broken Access Control |
| **Scanner Target** | Spring Security configuration classes (`.java`) |

---

## 1. Vulnerability Summary
Disabling Spring Security CSRF protection without configuring `SessionCreationPolicy.STATELESS` exposes cookie-authenticated sessions to CSRF attacks.

## 2. Secure Alternative
Enable CSRF protection (`CookieCsrfTokenRepository`) for browser sessions, or configure `SessionCreationPolicy.STATELESS` for stateless token APIs.
