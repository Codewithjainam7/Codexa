# CR-TF-001: Terraform Database Public Accessibility Enabled

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-TF-001` |
| **Category** | `SECURITY` |
| **Default Severity** | `CRITICAL` |
| **CWE Mapping** | [CWE-284: Improper Access Control](https://cwe.mitre.org/data/definitions/284.html) |
| **OWASP Mapping** | A05:2021 – Security Misconfiguration |
| **Scanner Target** | Terraform IaC (`.tf`, `.tf.json`) |

---

## 1. Vulnerability Summary
Setting `publicly_accessible = true` or `ipv4_enabled = true` on RDS/Cloud SQL instances exposes database listeners directly to the public internet.

## 2. Secure Alternative
Set `publicly_accessible = false` and place database instances inside private VPC subnets.
