# CR-TF-003: Terraform Public 0.0.0.0/0 Ingress on Sensitive Admin or DB Port

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-TF-003` |
| **Category** | `SECURITY` |
| **Default Severity** | `CRITICAL` |
| **CWE Mapping** | [CWE-284: Improper Access Control](https://cwe.mitre.org/data/definitions/284.html) |

## Summary
Exposing ports `22`, `3389`, `5432`, `3306`, `27017`, or `6379` to `0.0.0.0/0` in Terraform security groups invites internet-wide brute-force and exploit traffic.
