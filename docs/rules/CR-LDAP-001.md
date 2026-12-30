# CR-LDAP-001: LDAP Filter Injection via Unescaped JNDI Search

- **Severity**: HIGH
- **Category**: SECURITY
- **CWE**: CWE-90

## Description
Detects `DirContext.search(...)` or `ldap` search filter construction using unescaped string concatenation or `String.format`.

## Remediation
Use parameterized LDAP search filters (`"(uid={0})"` with `Object[]` filter arguments) or escape filter characters with `LdapEncoder.filterEncode()`.
