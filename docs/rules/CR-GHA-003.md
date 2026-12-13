# CR-GHA-003: GitHub Actions Broad write-all Token Permissions

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-GHA-003` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-269: Improper Privilege Management](https://cwe.mitre.org/data/definitions/269.html) |
| **Scanner Target** | `.github/workflows/*.yml`, `.github/workflows/*.yaml` |

## Summary
Granting `permissions: write-all` violates least privilege for `GITHUB_TOKEN` inside CI/CD workflows.
