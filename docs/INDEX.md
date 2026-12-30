# Codexa Comprehensive Documentation Index

Welcome to the definitive documentation portal for **Codexa: Deterministic AST Code Review & Production Readiness Platform**.

---

## 1. Empirical Performance & Accuracy Benchmarks
* [Codexa Engine Performance Targets & Empirical SLAs](benchmarks/performance-targets.md)
* [Accuracy, Precision & False Positive Benchmark Report](benchmarks/accuracy-and-false-positives.md)
* [Enterprise Monorepo Scaling Benchmarks & Delta Analysis](benchmarks/monorepo-scaling-guide.md)
* [AST Rule Engine Micro-Benchmarks & Latency Catalog](benchmarks/ast-rule-engine-throughput.md)
* [SQLite WAL Concurrency, IOPS & Transaction Benchmarks](benchmarks/sqlite-wal-concurrency-benchmarks.md)
* [Frontend Performance, Core Web Vitals & Lighthouse Metrics](benchmarks/frontend-render-benchmarks.md)

---

## 2. Features & User Experience
* [Security Playground & Code Sandbox](features/security-playground.md)
* [Interactive Visual SBOM & Blast-Radius Graph](features/sbom-blast-radius-graph.md)
* [Attack Surface Threat Map & Architectural Perimeter](features/attack-surface-threat-map.md)
* [Executive Dynamic Vector Trust Badges](features/executive-trust-badges.md)

---

## 3. Developer Extensions & Plugins
* [Chrome & Chromium Browser Extension](integrations/chrome-extension.md)
* [Visual Studio Code Extension](integrations/vscode-extension.md)
* [JetBrains IntelliJ IDEA Plugin](integrations/intellij-plugin.md)

---

## 4. Security Architecture & Ingress Defense
* [OAuth2 & OpenID Connect (OIDC) Enterprise Hardening](security/oauth2-oidc-hardening.md)
* [JSON Web Token (JWT) Defense-in-Depth Specification](security/jwt-security-best-practices.md)
* [Cross-Origin Resource Sharing (CORS) Security Architecture](security/cors-policy-architecture.md)
* [Cross-Site Request Forgery (CSRF) Modern SPA Defense](security/csrf-protection-guide.md)
* [Rate Limiting & Denial-of-Service Defense Architecture](security/rate-limiting-algorithms.md)
* [Content Security Policy (CSP) Level 3 Implementation](security/content-security-policy.md)

---

## 5. Rules Catalog & Standards
### Infrastructure-as-Code (IaC)
* [CR-IAC-001: Dockerfile Root Execution](rules/CR-IAC-001.md)
* [CR-IAC-002: Dockerfile Untagged Base Image (:latest)](rules/CR-IAC-002.md)
* [CR-IAC-003: Kubernetes Privileged Container Escalation](rules/CR-IAC-003.md)
* [CR-IAC-005: Terraform Unrestricted Ingress (0.0.0.0/0)](rules/CR-IAC-005.md)
* [CR-IAC-006: Terraform Unencrypted Storage Volumes](rules/CR-IAC-006.md)
* [CR-IAC-007: Overly Permissive Cloud IAM Wildcard Policy](rules/CR-IAC-007.md)
* [CR-IAC-008: Public Cloud Storage Bucket Exposure](rules/CR-IAC-008.md)
* [CR-IAC-009: Dockerfile SUID Escalation & Sudo Installation](rules/CR-IAC-009.md)
* [CR-IAC-010: Terraform RDS Unencrypted Storage & KMS Rotation Disabled](rules/CR-IAC-010.md)
* [CR-IAC-011: S3 Public Website Hosting & CloudFront Insecure Protocol](rules/CR-IAC-011.md)
* [CR-IAC-012: Unverified Remote Script Execution in Dockerfile](rules/CR-IAC-012.md)
* [CR-IAC-013: Hardcoded Secret Baked Into Dockerfile ENV or ARG](rules/CR-IAC-013.md)
* [CR-IAM-002: Cloud IAM Administrator Policy Attachment](rules/CR-IAM-002.md)
* [CR-ACTUATOR-001: Spring Boot Actuator Wildcard Exposure](rules/CR-ACTUATOR-001.md)
* [CR-TF-001: Terraform Database Public Accessibility Enabled](rules/CR-TF-001.md)
* [CR-SPRING-001: Spring Security CSRF Protection Disabled in Stateful Context](rules/CR-SPRING-001.md)
* [CR-PY-001: Python Dynamic Code Execution via eval() or exec()](rules/CR-PY-001.md)
* [CR-DOCKER-001: Dockerfile Missing HEALTHCHECK Instruction](rules/CR-DOCKER-001.md)
* [CR-GHA-003: GitHub Actions Broad write-all Token Permissions](rules/CR-GHA-003.md)
* [CR-SQL-002: Spring JdbcTemplate Dynamic SQL Concatenation](rules/CR-SQL-002.md)
* [CR-CRYPTO-003: JWT Builder Missing Token Expiration Claim](rules/CR-CRYPTO-003.md)
* [CR-TF-002: Terraform Unencrypted Block Storage Volume](rules/CR-TF-002.md)
* [CR-JAVA-001: Insecure Temporary File Creation via File.createTempFile](rules/CR-JAVA-001.md)
* [CR-JS-001: Unsafe DOM HTML Injection (innerHTML / dangerouslySetInnerHTML)](rules/CR-JS-001.md)
* [CR-PY-002: Python Subprocess Invocation with shell=True / os.system](rules/CR-PY-002.md)
* [CR-REDIRECT-001: Unvalidated Open Redirect in HTTP Response](rules/CR-REDIRECT-001.md)
* [CR-REFLECT-001: Unsafe Dynamic Reflection / Class Loading](rules/CR-REFLECT-001.md)
* [CR-COOKIE-001: Cookie Missing HttpOnly or Secure Flag](rules/CR-COOKIE-001.md)
* [CR-TF-003: Terraform Public Ingress on Sensitive Port](rules/CR-TF-003.md)
* [CR-GRAPHQL-002: GraphQL Query Batching Enabled Without Rate Limits](rules/CR-GRAPHQL-002.md)
* [CR-CORS-003: CORS Wildcard Origin Combined with Credentials](rules/CR-CORS-003.md)
* [CR-DESER-003: Unsafe YAML Deserialization Without SafeLoader](rules/CR-DESER-003.md)
* [CR-SSRF-003: Outbound HTTP Request with Unvalidated User URL](rules/CR-SSRF-003.md)
* [CR-SPEL-001: Spring Expression Language (SpEL) Injection](rules/CR-SPEL-001.md)
* [CR-ZIP-001: Archive Extraction Path Traversal (Zip Slip)](rules/CR-ZIP-001.md)
* [CR-DOCKER-002: Dockerfile Runs Container as Root Without USER Instruction](rules/CR-DOCKER-002.md)
* [CR-LDAP-001: LDAP Filter Injection via Unescaped JNDI Search](rules/CR-LDAP-001.md)
* [CR-XPATH-001: XPath Expression Injection](rules/CR-XPATH-001.md)

### Advanced Web, Application Protocols & CI/CD
* [CR-HTTP-001: HTTP Request Smuggling & Hop-by-Hop Header Injection](rules/CR-HTTP-001.md)
* [CR-PROTO-001: Server-Side Prototype Pollution via JSON Reviver & Merge](rules/CR-PROTO-001.md)
* [CR-OAUTH-001: OAuth2 Open Redirect & Missing PKCE](rules/CR-OAUTH-001.md)
* [CR-DESER-002: Polyglot Insecure Deserialization in Python & Node.js](rules/CR-DESER-002.md)
* [CR-CORS-002: Insecure CORS Policy & Credential Leakage](rules/CR-CORS-002.md)
* [CR-CICD-001: CI/CD Pipeline Script Injection & Untrusted PR Checkout](rules/CR-CICD-001.md)
* [CR-ARCH-002: Architectural Layer Boundary Inversion](rules/CR-ARCH-002.md)
* [CR-THREAD-001: ThreadLocal Context Leakage & Missing Cleanup](rules/CR-THREAD-001.md)
* [CR-SSRF-002: Cloud Metadata IMDSv1 Exposure & Link-Local SSRF](rules/CR-SSRF-002.md)
* [CR-S3-002: Terraform S3 Bucket Missing Server-Side Encryption](rules/CR-S3-002.md)
* [CR-GHA-002: Unpinned Third-Party GitHub Action (Mutable Tag)](rules/CR-GHA-002.md)
* [CR-JWT-002: Weak or Hardcoded JWT HMAC Signing Secret](rules/CR-JWT-002.md)
* [CR-XXE-001: XML External Entity (XXE) Injection](rules/CR-XXE-001.md)
* [CR-SSTI-001: Server-Side Template Injection (SSTI)](rules/CR-SSTI-001.md)
* [CR-JWT-001: Insecure JWT Validation & Algorithm Confusion](rules/CR-JWT-001.md)
* [CR-REDOS-001: Regular Expression Denial of Service (ReDoS)](rules/CR-REDOS-001.md)
* [CR-RSC-001: Unauthenticated Next.js Server Action Mutation](rules/CR-RSC-001.md)
* [CR-CRYPTO-002: Insecure Cipher Mode (ECB), Static IV & Weak Keys](rules/CR-CRYPTO-002.md)
* [CR-GRAPHQL-001: GraphQL Query Depth Limiting & Production Introspection](rules/CR-GRAPHQL-001.md)
* [CR-WEBSOCKET-001: Insecure WebSocket Origin Validation (CSWSH)](rules/CR-WEBSOCKET-001.md)
* [CR-GRPC-001: gRPC Plaintext Channel & Unauthenticated Service](rules/CR-GRPC-001.md)
* [CR-REDIS-001: Redis Command & Lua Script Injection](rules/CR-REDIS-001.md)
* [CR-NOSQL-001: NoSQL Operator Injection & $where Execution](rules/CR-NOSQL-001.md)
* [CR-RACE-001: Time-of-Check to Time-of-Use (TOCTOU) Race Condition](rules/CR-RACE-001.md)
* [CR-MEMORY-001: Unclosed Stream & Native Resource Leak](rules/CR-MEMORY-001.md)
* [CR-DEAD-001: Dead Code & Unreachable Branch Detection](rules/CR-DEAD-001.md)

### Kubernetes & Supply Chain Hardening
* [CR-K8S-001: Kubernetes HostPath Mount & Insecure SecurityContext](rules/CR-K8S-001.md)
* [CR-K8S-002: Kubernetes Secret Ingestion via Environment Variables](rules/CR-K8S-002.md)
* [CR-K8S-003: Kubernetes Pod Host Namespace Escape Risk](rules/CR-K8S-003.md)
* [CR-K8S-004: Kubernetes Unconfined Seccomp or AppArmor Profile](rules/CR-K8S-004.md)
* [CR-K8S-005: Kubernetes Container Missing CPU/Memory Resource Limits](rules/CR-K8S-005.md)
* [CR-K8S-006: Kubernetes ServiceAccount Token Automount Enabled](rules/CR-K8S-006.md)
* [CR-HELM-001: Hardcoded Secrets in Helm Chart Values](rules/CR-HELM-001.md)
* [CR-SUPPLY-001: Dependency Confusion & Supply Chain Insecurity](rules/CR-SUPPLY-001.md)

### OWASP API Security Top 10 (2023)
* [CR-API-001: Mass Assignment & BOPLA](rules/CR-API-001.md)
* [CR-API-002: Unrestricted Resource Consumption & Pagination](rules/CR-API-002.md)
* [CR-API-003: Broken Function Level Authorization (BFLA)](rules/CR-API-003.md)

### OWASP Top 10 for Large Language Models (LLMs)
* [CR-LLM-001: Direct Prompt Injection](rules/CR-LLM-001.md)
* [CR-LLM-002: Insecure Output Handling & Sinks](rules/CR-LLM-002.md)
* [CR-LLM-003: Insecure Autonomous AI Agent Tool Execution](rules/CR-LLM-003.md)

### Open-Source Legal Compliance
* [CR-LIC-001: Viral Copyleft License Detection (GPL/AGPL)](rules/CR-LIC-001.md)

---

## 6. Enterprise Regulatory Compliance
* [CIS Controls v8 Technical Safeguards Matrix](compliance/cis-controls-v8.md)
* [ENISA Cloud Security Guidelines & EUCS Compliance Matrix](compliance/enisa-cloud-security.md)
* [NIST SP 800-53 Rev. 5 Technical Controls Mapping](compliance/nist-800-53.md)
* [OWASP ASVS v4.0 Application Security Verification Standard](compliance/asvs-mapping.md)
* [SOC 2 Type II Audit Readiness Guide](compliance/soc2-type2-audit-guide.md)
* [ISO/IEC 27001:2022 Annex A Controls Mapping](compliance/iso27001-annex-a.md)
* [PCI-DSS v4.0 Secure Software Lifecycle Mapping](compliance/pci-dss-v4.md)
* [FedRAMP Moderate Security Baseline Technical Control Mapping](compliance/fedramp-moderate-mapping.md)
* [HIPAA Security Rule Technical Safeguards Implementation Guide](compliance/hipaa-technical-safeguards.md)
* [2024 CWE Top 25 Most Dangerous Software Weaknesses](compliance/cwe-top-25-coverage.md)
* [Comprehensive Enterprise Compliance Matrix](compliance/compliance-matrix.md)

---

## 7. Architecture & Internal Systems
* [ADR-0009: Interprocedural Taint Flow & Call Graph Architecture](adr/0009-interprocedural-taint-and-call-graph.md)
* [Deterministic AST Parser Engine & Rule Lifecycle](architecture/ast-parser-engine.md)
* [Multi-Engine Threat Modeling & Surface Discovery](architecture/multi-engine-threat-modeling.md)
* [Production Readiness Scoring Formula](architecture/scoring-formula.md)
* [Production Readiness Scoring Formula Calibration](architecture/score-weighting-calibration.md)
* [SQLite Write-Ahead Logging (WAL) Concurrency Tuning](architecture/sqlite-wal-concurrency.md)
* [Java 21 Virtual Threads & Fiber Concurrency](architecture/virtual-threads-deep-dive.md)
* [OpenRouter Multi-LLM Resilient Fallback Routing](architecture/openrouter-ai-fallback.md)
* [SARIF v2.1.0 Specification & GitHub Code Scanning](architecture/sarif-v21-specification.md)
* [Server-Sent Events (SSE) Live Review Streaming Engine](architecture/streaming-sse-architecture.md)
* [Content-Addressable Storage (CAS) & AST Hash Caching](architecture/content-addressable-storage.md)
* [Spring Boot 3 Bean Lifecycle & Dependency Injection](architecture/dependency-injection-framework.md)
* [Multi-Stage Ingestion & Analysis Orchestrator](architecture/pipeline-orchestrator.md)
* [Interprocedural Taint Flow Analysis Engine](architecture/taint-analysis-engine.md)
* [JS/TS Structural Analyzer & Intra-Function Variable Taint](architecture/js-ts-structural-analyzer.md)
* [SBOM & CVE Dependency Scanner](architecture/sbom-cve-scanner.md)

---

## 8. Operations, Cloud Deployment & Observability
* [Render Production Operations Runbook](operations/render-production-runbook.md)
* [Multi-Container Docker Compose Production Guide](operations/docker-compose-production.md)
* [Kubernetes GitOps Continuous Delivery with ArgoCD](operations/kubernetes-gitops-argo.md)
* [Prometheus Metrics Catalog & Micrometer Instrumentation](operations/prometheus-metrics-catalog.md)
* [Grafana Observability Dashboards & Alert Rules](operations/grafana-dashboard-templates.md)
* [Centralized Log Aggregation with Promtail & Loki](operations/log-aggregation-loki.md)
* [Business Continuity & Disaster Recovery (BCDR) Runbook](operations/disaster-recovery-plan.md)
* [Docker Container Setup Guide](deployment/docker-setup.md)
* [Production Deployment Checklist](deployment/production-checklist.md)
