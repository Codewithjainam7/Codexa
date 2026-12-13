# CR-DOCKER-001: Dockerfile Missing HEALTHCHECK Instruction

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-DOCKER-001` |
| **Category** | `OPERATIONS` |
| **Default Severity** | `LOW` |
| **CWE Mapping** | [CWE-703: Improper Check or Handling of Exceptional Conditions](https://cwe.mitre.org/data/definitions/703.html) |
| **Scanner Target** | `Dockerfile`, `*.dockerfile` |

## Summary
Container images lacking a `HEALTHCHECK` instruction prevent container runtimes from detecting deadlocked processes.
