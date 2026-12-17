# CR-TF-002: Terraform Unencrypted Block Storage Volume

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-TF-002` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-311: Missing Encryption of Sensitive Data](https://cwe.mitre.org/data/definitions/311.html) |
| **Scanner Target** | Terraform IaC (`.tf`, `.tf.json`) |

## Summary
Disabling encryption (`encrypted = false`) on EBS or cloud block volumes stores sensitive workloads and snapshots in plaintext.
