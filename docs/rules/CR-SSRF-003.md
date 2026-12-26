# CR-SSRF-003: Outbound HTTP Request with Unvalidated User URL

- **Severity**: HIGH
- **Category**: SECURITY
- **CWE**: CWE-918

## Description
Flags `fetch(...)` and `axios.*(...)` calls receiving URLs directly or via local variables derived from `req.query`, `req.params`, or `req.body`.

## Remediation
Validate target URLs against an explicit host allowlist and reject private/link-local IP addresses before issuing outbound requests.
