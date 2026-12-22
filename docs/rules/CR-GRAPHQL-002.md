# CR-GRAPHQL-002: GraphQL Unbounded Batching Attack Exposure

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-GRAPHQL-002` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-770: Allocation of Resources Without Limits or Throttling](https://cwe.mitre.org/data/definitions/770.html) |

## Summary
Enabling `allowBatchedHttpRequests: true` without `maxBatchSize` lets attackers pack hundreds of queries/mutations into a single HTTP request to bypass rate limits.
