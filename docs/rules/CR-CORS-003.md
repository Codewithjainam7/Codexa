# CR-CORS-003: CORS Wildcard Origin Combined with Credentials

- **Severity**: HIGH
- **Category**: SECURITY
- **CWE**: CWE-942

## Description
Detects CORS configurations combining `origin: "*"` with `credentials: true`, which weakens cross-origin isolation when paired with reflected origin headers.

## Remediation
Use an explicit origin allowlist or disable `credentials: false`.
