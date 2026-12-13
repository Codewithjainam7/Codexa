# CR-CRYPTO-003: JWT Builder Missing Token Expiration Claim

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-CRYPTO-003` |
| **Category** | `SECURITY` |
| **Default Severity** | `MEDIUM` |
| **CWE Mapping** | [CWE-613: Insufficient Session Expiration](https://cwe.mitre.org/data/definitions/613.html) |
| **Scanner Target** | Java JWT issuance classes (`.java`) |

## Summary
Issuing JWTs with `Jwts.builder()` without `.expiration(...)` / `.setExpiration(...)` creates non-expiring bearer credentials.
