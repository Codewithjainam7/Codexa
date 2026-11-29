# CR-IAM-002: Cloud IAM Administrator Policy Attachment

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-IAM-002` |
| **Category** | `SECURITY` |
| **Default Severity** | `CRITICAL` |
| **CWE Mapping** | [CWE-269: Improper Privilege Management](https://cwe.mitre.org/data/definitions/269.html) |
| **OWASP Mapping** | A01:2021 – Broken Access Control |
| **Scanner Target** | Terraform (`.tf`), CloudFormation / IAM (`.json`, `.yml`, `.yaml`) |

---

## 1. Vulnerability Summary
Attaching the managed `AdministratorAccess` policy or specifying wildcard `"Resource": "*"` across IAM roles grants unrestricted permissions across every AWS/cloud API in the account.

---

## 2. Secure Alternative
Create scoped custom IAM policies enumerating the exact API actions and resource ARNs required by the workload.
