# CR-SQL-002: Spring JdbcTemplate Dynamic SQL Concatenation

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-SQL-002` |
| **Category** | `SECURITY` |
| **Default Severity** | `CRITICAL` |
| **CWE Mapping** | [CWE-89: SQL Injection](https://cwe.mitre.org/data/definitions/89.html) |
| **Scanner Target** | Spring Java services/repositories (`.java`) |

## Summary
Concatenating strings directly into `JdbcTemplate` queries bypasses JDBC parameter binding and enables SQL injection.
