# CR-JAVA-001: Insecure Temporary File Creation via File.createTempFile

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-JAVA-001` |
| **Category** | `SECURITY` |
| **Default Severity** | `MEDIUM` |
| **CWE Mapping** | [CWE-377: Insecure Temporary File](https://cwe.mitre.org/data/definitions/377.html) |
| **Scanner Target** | Java sources (`.java`) |

## Summary
`File.createTempFile()` allocates files in shared temp directories with permissive default permissions; prefer `Files.createTempFile()`.
