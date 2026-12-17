# CR-PY-002: Python Subprocess Invocation with shell=True / os.system

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-PY-002` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-78: OS Command Injection](https://cwe.mitre.org/data/definitions/78.html) |
| **Scanner Target** | Python modules (`.py`) |

## Summary
Invoking `subprocess.run(..., shell=True)` or `os.system(...)` routes commands through `/bin/sh`, risking shell injection if any argument is dynamic.
