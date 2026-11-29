# CR-ACTUATOR-001: Spring Boot Actuator Wildcard Exposure

| Metadata | Details |
| :--- | :--- |
| **Rule ID** | `CR-ACTUATOR-001` |
| **Category** | `SECURITY` |
| **Default Severity** | `HIGH` |
| **CWE Mapping** | [CWE-215: Insertion of Sensitive Information Into Debugging Code](https://cwe.mitre.org/data/definitions/215.html) |
| **OWASP Mapping** | A05:2021 – Security Misconfiguration |
| **Scanner Target** | Spring configuration files (`application*.properties`, `application*.yml`, `application*.yaml`) |

---

## 1. Vulnerability Summary
Exposing `management.endpoints.web.exposure.include=*` enables sensitive operational endpoints such as `/actuator/env`, `/actuator/heapdump`, `/actuator/beans`, and `/actuator/mappings` on HTTP listeners.

---

## 2. Secure Alternative
Expose only non-sensitive health/metrics endpoints (`management.endpoints.web.exposure.include=health,info`) and isolate actuator ports behind authenticated internal network policies.
