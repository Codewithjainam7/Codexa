# CR-SSRF-002: Cloud Metadata IMDSv1 Exposure & Link-Local SSRF Target

| Attribute | Details |
|---|---|
| **Rule ID** | `CR-SSRF-002` |
| **Category** | Security |
| **Severity** | Critical |
| **Confidence** | High |
| **CWE** | [CWE-918: Server-Side Request Forgery (SSRF)](https://cwe.mitre.org/data/definitions/918.html) |
| **OWASP Top 10** | A10:2021 - Server-Side Request Forgery |

---

## Description
Cloud compute instances (AWS EC2, GCP Compute Engine, Alibaba Cloud) expose instance IAM credentials and identity metadata over unauthenticated link-local IP addresses such as `169.254.169.254` or `metadata.google.internal`. Leaving AWS IMDSv1 enabled (`http_tokens = "optional"`) or allowing outbound HTTP fetches to resolve link-local ranges enables attackers exploiting SSRF to steal temporary cloud credentials.

---

## Non-Compliant Code Example
```hcl
resource "aws_instance" "web" {
  ami           = "ami-0c55b159cbfafe1f0"
  instance_type = "t3.micro"

  metadata_options {
    http_tokens = "optional" # Vulnerable: permits unauthenticated IMDSv1
  }
}
```

---

## Compliant Solution
```hcl
resource "aws_instance" "web" {
  ami           = "ami-0c55b159cbfafe1f0"
  instance_type = "t3.micro"

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required" # Enforces IMDSv2 session headers
    http_put_response_hop_limit = 1
  }
}
```
