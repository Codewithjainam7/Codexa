# CR-DESER-003: Unsafe YAML Deserialization Without SafeLoader

- **Severity**: CRITICAL
- **Category**: SECURITY
- **CWE**: CWE-502

## Description
Detects `new Yaml().load(...)` in Java (SnakeYAML) and `yaml.load(...)` without `SafeLoader` in Python, which allow arbitrary type instantiation during YAML parsing.

## Remediation
- **Java**: `new Yaml(new SafeConstructor(new LoaderOptions()))`
- **Python**: `yaml.safe_load(data)`
