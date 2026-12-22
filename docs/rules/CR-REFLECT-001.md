# CR-REFLECT-001: Unsafe Dynamic Reflection via Class.forName

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-REFLECT-001` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-470: Use of Externally-Controlled Input to Select Classes or Code](https://cwe.mitre.org/data/definitions/470.html) |

## Summary
Passing dynamic expressions to `Class.forName()` without an explicit allowlist allows attackers to load arbitrary classpath classes.
