# Codexa 🛡️
> **AI-Assisted Code Review, Static Security Auditing & Production-Readiness Platform**

[![Java](https://img.shields.io/badge/Java-21%20LTS-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.3-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Vite + React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite%205-blue.svg)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8.svg)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-152%20Passing%20(100%25)-emerald.svg)]()
[![Production Status](https://img.shields.io/badge/Render%20Cloud-LIVE%20%7C%20UP-success.svg)](https://codexa-ye85.onrender.com)
[![Rules](https://img.shields.io/badge/Rules-100%2B%20AST%20%26%20Polyglot-purple.svg)](docs/RULES_CATALOG.md)
[![Scale](https://img.shields.io/badge/Ingestion-3%20GB%20%7C%2050%2C000%20Files-blue.svg)](docs/benchmarks/performance-targets.md)
[![Taint](https://img.shields.io/badge/Taint%20Analysis-Interprocedural-orange.svg)](docs/architecture/taint-analysis-engine.md)
[![CallGraph](https://img.shields.io/badge/Call%20Graph-Interprocedural-blue.svg)](docs/architecture/call-graph-engine.md)
[![Cognitive](https://img.shields.io/badge/Cognitive%20Complexity-SonarQube%20Spec-emerald.svg)](docs/architecture/cognitive-complexity.md)
[![SARIF](https://img.shields.io/badge/SARIF-v2.1.0%20GitHub%20Ready-green.svg)](docs/SARIF_INTEGRATION.md)
[![SBOM](https://img.shields.io/badge/SBOM-CycloneDX%20v1.5-blue.svg)](docs/features/sbom-blast-radius-graph.md)
[![OWASP](https://img.shields.io/badge/Security-OWASP%20Top%2010%20%2B%20LLM-red.svg)](https://owasp.org/www-project-top-ten/)
[![Container](https://img.shields.io/badge/Docker-Non--Root%20Hardened-2496ED.svg)](Dockerfile)

---

## 🌐 Live Platform & Ecosystem Links

| Platform Component | Status | Link |
| :--- | :---: | :--- |
| 🚀 **Live Production Platform** | `ONLINE` | **[https://codexa-ye85.onrender.com](https://codexa-ye85.onrender.com)** |
| 🎮 **Interactive Security Playground** | `ONLINE` | **[Launch Sandbox](https://codexa-ye85.onrender.com/#playground)** |
| 📖 **Interactive Swagger / OpenAPI Docs** | `ONLINE` | **[API Reference](https://codexa-ye85.onrender.com/swagger-ui.html)** |
| 📚 **Master Documentation Index (140+ Guides)** | `v2.5` | **[`docs/INDEX.md`](docs/INDEX.md)** |
| 🧩 **Chrome & Chromium Browser Extension** | `v1.0` | **[`extensions/chrome`](extensions/chrome)** |
| 💻 **Visual Studio Code Extension** | `v1.0` | **[`extensions/vscode`](extensions/vscode)** |
| ☕ **JetBrains IntelliJ IDEA Plugin** | `v1.0` | **[`extensions/intellij`](extensions/intellij)** |
| 📊 **Empirical Performance Benchmarks** | `v2.5` | **[`docs/benchmarks/performance-targets.md`](docs/benchmarks/performance-targets.md)** |

---

## ⚡ Overview in 3 Points: What is Codexa?

1. 🛡️ **Deterministic AST & Polyglot Security Engine**  
   Unlike noisy regex linters, Codexa constructs typed Abstract Syntax Trees (JavaParser + Polyglot) to detect real vulnerabilities—OWASP Top 10 (SQLi, Command Injection, SSRF, Deserialization), Infrastructure-as-Code (Dockerfile root execution, Kubernetes privilege escalation, Terraform open CIDRs), and OWASP LLM 2025 (Prompt Injection). Zero code execution, zero classloader risk.

2. 🎮 **Interactive Security Playground & 1-Click AI Fix**  
   Developers can test code snippets in real time in our browser sandbox across Java, Python, JavaScript, and Dockerfiles. Instantly observe rule triggers, line-level CWE explanations, and apply 1-click hardened AI refactors (e.g. converting raw SQL concats into parameterized `PreparedStatement` bindings).

3. 📊 **Dual-Spectrum Architecture & Dynamic Trust Badges**  
   Bridges internal White-Box AST complexity metrics (McCabe CC, nesting depth) with external Black-Box Attack Surface Threat Mapping. Generates downloadable CycloneDX v1.5 / SPDX SBOMs with CVE blast-radius calculations, plus dynamic vector SVG trust badges for your repository README.

---

## 📌 1. Product Vision & Problem Statement

The emergence of AI coding assistants (GitHub Copilot, Cursor, Claude Code, ChatGPT) has catalyzed high-velocity **"vibe-coding"** — software constructed rapidly from prompt iterations. While vibe-coded software frequently appears syntactically clean and functional on the surface, empirical security audits reveal that it often harbors critical latent risks:
- Subtle **OWASP Top 10 vulnerabilities** (SQL Injection, Command Injection, Insecure Deserialization, SSRF, Path Traversal).
- **Missing access control gates** on exposed controller endpoints.
- **Leaked secrets**, API tokens, and hardcoded private keys.
- **Architectural debt**: runaway cyclomatic complexity, deeply nested control flows, layer bleeding, and unhandled edge-case exceptions.
- **Zero operational hardening**: unvalidated inputs, permissive CORS configurations, and insecure defaults.

### What Codexa Does
**Codexa** answers the vital engineering and executive question: **"Can this code safely move toward production?"**

Codexa functions as an autonomous, pre-deployment static security, structural quality, and operational readiness gatekeeper. Users submit untrusted repositories via **ZIP archive (up to 3.0 GB / 50,000 files)** or a **public GitHub repository URL**. Codexa safely stages the code in an isolated sandbox, executes high-throughput parallel AST static analysis with zero dynamic code execution, collects deep **White-Box AST structural complexity** and **Black-Box API attack surface mappings**, calculates an explainable **Production Readiness Score (0–100)** across 5 dimensions, enriches critical findings with AI-assisted remediation diffs, and provides an interactive 5-tab dashboard alongside executive audit reports in **PDF, HTML, Markdown, and JSON**.

> **⚠️ Advisory Disclaimer**: Codexa is an advisory static analysis, educational audit, and pre-deployment gatekeeper platform. It is not a formal legal security certification. A clean scan does not guarantee the absence of all vulnerabilities or zero-day exploits. All automated remediations and code patches must undergo human peer review and regression testing prior to production rollout.

### 📖 Key Documentation Links
- 🛡️ **[Complete Technical Capabilities](docs/CAPABILITIES.md)**: Exhaustive breakdown of ingestion, AST parsing, polyglot analysis, and scoring.
- 🏆 **[Achievements, Milestones & SmartLot Case Study](docs/ACHIEVEMENTS.md)**: Real-world production audit findings, 152 passing tests, and monorepo benchmarks.
- 📋 **[Static Rule Catalog](docs/RULES_CATALOG.md)**: Complete guide to all 35+ rules mapped to OWASP Top 10 and CWE.
- ⚡ **[Scale & Performance Benchmarks](docs/benchmarks/performance-targets.md)**: p50/p90/p99 SLAs, 3GB Monorepo ingestion, and throughput metrics.
- 📚 **[Master Documentation Index](docs/INDEX.md)**: Central directory linking all 140+ architectural and operational guides.

---

## 🏗️ 2. High-Level Architecture & Analysis Pipeline

Codexa executes a multi-stage deterministic analysis pipeline engineered for maximum throughput, zero code execution, and defensive isolation:

```mermaid
flowchart TD
    subgraph Ingestion ["1. High-Scale Ingestion & Sandboxing"]
        A["Client Input: GitHub URL or ZIP Upload (Up to 3GB)"]
        B["Security Perimeter: Zip Slip, SSRF Defense & Token Bucket Rate Limiter"]
        C["High-Throughput Streaming Extractor (64KB Buffers, 50,000 Files)"]
        A --> B --> C
    end

    subgraph StaticEngine ["2. Parallel Static Analysis Engine"]
        D["Parallel AST Parser (JavaParser 3.26+, ForkJoinPool)"]
        E["23+ Deterministic AST Rules (OWASP Top 10, CWE Mapping)"]
        F["White-Box Code Audit (Cyclomatic Complexity, Nesting Depth, Method LOC)"]
        G["Black-Box Attack Surface Map (Route Discovery, Auth Boundary Checks)"]
        C --> D
        D --> E
        D --> F
        D --> G
    end

    subgraph Intelligence ["3. Scoring & Remediation Engine"]
        H["Issue Priority Engine: P = Ws × Wc × We × Wi"]
        I["5-Dimension Readiness Score (0–100: Security, Quality, Operations)"]
        J["AI Remediation Engine (NVIDIA Nemotron via OpenRouter API)"]
        K["Zero-Cost Deterministic Remediation Engine (Offline Fallback)"]
        E --> H
        F --> I
        G --> I
        H --> J
        J -.->|"Network / Offline Fallback"| K
    end

    subgraph Delivery ["4. Storage & Executive Delivery"]
        L["Dual-Profile Persistence (H2 In-Memory / PostgreSQL + Flyway)"]
        M["5-Tab Interactive Dashboard (React 18 + Vite + TailwindCSS)"]
        N["Multi-Format Executive Exporters (PDF, HTML, Markdown, JSON)"]
        O["Cross-Platform Mobile App (Capacitor Android)"]
        I --> L
        J --> L
        K --> L
        L --> M
        L --> N
        L --> O
    end
```

### Key Architectural Tenets

| Tenet | Technical Implementation |
| :--- | :--- |
| **Strict Zero Code Execution** | Target code is never compiled, never interpreted, never executed in a JVM runtime classloader, and never invoked in sub-processes. Analysis is strictly lexical and AST-based. |
| **High-Throughput Parallel AST** | AST construction utilizes a managed `ForkJoinPool` with `ThreadLocal<JavaParser>` instances, eliminating lock contention and parser re-allocation overhead across worker threads. |
| **High-Scale Ingestion Boundaries** | Accommodates enterprise repositories up to **3,072 MB (3.0 GB)** upload size, **3,500 MB** request payload, **4,000 MB** extracted disk quota, and **50,000 files** per scan with a 30-minute processing timeout. |
| **Defense-in-Depth Isolation** | All archives are extracted into unique UUID-isolated staging paths (`.staging/<uuid>`) and rigorously purged upon analysis completion. |
| **Deterministic Fallback Routing** | The analysis pipeline functions with 100% fidelity even when completely disconnected from the Internet or third-party AI APIs via the built-in deterministic remediation engine. |

---

## 🔬 3. Dual-Spectrum Inspection Engine

Codexa bridges the traditional divide between internal source code static analysis and external black-box dynamic surface mapping through its **Dual-Spectrum Inspection Engine**:

```
                              ┌────────────────────────────────────────────────────────┐
                              │           Codexa Dual-Spectrum Inspection              │
                              └───────────────────────────┬────────────────────────────┘
                                                          │
                    ┌─────────────────────────────────────┴─────────────────────────────────────┐
                    ▼                                                                           ▼
┌───────────────────────────────────────┐                                   ┌───────────────────────────────────────┐
│     White-Box AST Code Audit          │                                   │    Black-Box Attack Surface Scanner   │
├───────────────────────────────────────┤                                   ├───────────────────────────────────────┤
│ • McCabe Cyclomatic Complexity        │                                   │ • Automated HTTP Route Discovery      │
│ • Maximum Control-Flow Nesting Depth  │                                   │ • Ingress Parameter & Body Extraction │
│ • Method & Class Line Length Metrics  │                                   │ • Access Control Boundary Check       │
│ • Structural Tally (Classes/Methods)  │                                   │ • Route Risk Rating (High/Med/Low)    │
│ • Top Complex Files Leaderboard       │                                   │ • Perimeter Defense Posture Check     │
└───────────────────────────────────────┘                                   └───────────────────────────────────────┘
```

### A. White-Box AST Code Audit (Internal Structural Integrity)
The white-box collector traverses parsed Abstract Syntax Trees to measure architectural health and maintainability:
- **Cyclomatic Complexity (McCabe Metric)**: Computes decision points ($M = E - N + 2P$) for every method, identifying branching bottlenecks and hard-to-test code paths ($CC > 15$ flagged).
- **Maximum Nesting Depth**: Analyzes AST block indentation hierarchy to detect deep control flow nesting ($> 4$ levels) and the "arrow anti-pattern".
- **Method & Class Dimensions**: Flags bloated monolithic methods ($> 50$ lines) and God-classes.
- **Structural Inventory**: Tallies total classes, interfaces, methods, fields, executable LOC, comment LOC, and blank lines.
- **Top Complex Files Leaderboard**: Ranks the top 10 most complex files across the project with immediate refactoring recommendations.

### B. Black-Box Attack Surface Simulation (External Perimeter Vulnerability)
Simulates an external penetration tester mapping out the application's attack surface without running the app:
- **Route Discovery**: Identifies all exposed HTTP endpoints declared across controllers (`@GetMapping`, `@PostMapping`, `@PutMapping`, `@DeleteMapping`, `@PatchMapping`, `@RequestMapping`, Express routers, FastAPI routes).
- **Parameter & Payload Extraction**: Maps incoming request vectors (`@PathVariable`, `@RequestParam`, `@RequestBody`, query params, headers).
- **Access Control Boundary Verification**: Analyzes whether routes enforce authorization gates (`@PreAuthorize`, `@Secured`, `@RolesAllowed`) or are exposed to the public internet without defense.
- **Attack Surface Risk Rating**: Categorizes each endpoint as `HIGH`, `MEDIUM`, or `LOW` risk based on HTTP verb (mutating state via POST/PUT/DELETE vs read-only GET), input surface area, and auth enforcement.
- **Perimeter Defense Posture**: Evaluates CORS configuration, CSRF tokens, rate limiting status, and input validation annotations (`@Valid`, `@NotNull`).

---

## 🛡️ 4. Static Rule Catalog (70+ Built-in & Polyglot Rules)

Codexa's rule engine evaluates every AST node against **70+ deterministic static rules** mapped to **OWASP Top 10 (2021)**, **CWE Top 25**, **OWASP API Security**, **CIS Controls v8**, and **OWASP LLM (2025)**. For the exhaustive catalog, see **[RULES_CATALOG.md](docs/RULES_CATALOG.md)**:

| Rule ID | Rule Name | Category | Severity | OWASP Top 10 | CWE ID | Detection Logic |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `CR-SQL-001` | SQL Injection via Concatenation | SECURITY | CRITICAL | A03:2021-Injection | CWE-89 | Unsanitized string concatenation or dynamic formatting in `Statement.executeQuery()`, JPA native queries, or raw SQL strings. |
| `CR-CMD-001` | Command Injection & Process Exec | SECURITY | CRITICAL | A03:2021-Injection | CWE-78 | Execution of OS commands via `Runtime.getRuntime().exec()` or `ProcessBuilder` with unsanitized parameters. |
| `CR-SEC-005` | Insecure Object Deserialization | SECURITY | CRITICAL | A08:2021-Software and Data Integrity | CWE-502 | Direct deserialization of untrusted byte streams using `ObjectInputStream.readObject()` without type filtering. |
| `CR-RLS-001` | Insecure Row-Level Security Policy | SECURITY | CRITICAL | A01:2021-Broken Access Control | CWE-862 | Administrative SQL scripts granting unconditional anonymous access (`CREATE POLICY ... FOR ALL USING (true)`). Decodes UTF-16LE/BE and UTF-8. |
| `CR-SEC-010` | Disabled TLS/SSL Certificate Validation | SECURITY | CRITICAL | A02:2021-Cryptographic Failures | CWE-295 | Empty `checkServerTrusted()` or `checkClientTrusted()` implementations in custom `X509TrustManager` instances. |
| `CR-SEC-001` | Hardcoded Secrets & API Keys | SECURITY | HIGH | A07:2021-Identification & Auth | CWE-798 | Entropy analysis and regex matching for embedded AWS keys (`AKIA...`), GitHub tokens (`ghp_...`), JWT secrets, and private keys. |
| `CR-SEC-002` | Fallback Secret Assignment | SECURITY | HIGH | A07:2021-Identification & Auth | CWE-798 | Embedded fallback tokens in logical OR (`\|\|`) or nullish coalescing (`??`) assignments (`process.env.TOKEN \|\| 'secret'`). |
| `CR-SEC-003` | Path Traversal & Arbitrary File Access | SECURITY | HIGH | A01:2021-Broken Access Control | CWE-22 | Instantiation of `File` or `Path` using external request parameters without canonical containment validation. |
| `CR-SEC-004` | Server-Side Request Forgery (SSRF) | SECURITY | HIGH | A10:2021-SSRF | CWE-918 | Outbound HTTP requests (`HttpURLConnection`, `HttpClient`, `RestTemplate`) constructed with user-controllable target URLs. |
| `CR-SEC-006` | CSRF & State Mutation in Safe GET | SECURITY | HIGH | A01:2021-Broken Access Control | CWE-352 | State modification (database writes, deletions, updates) invoked within HTTP GET endpoint handlers. |
| `CR-SEC-007` | Insecure Random Number Generator | SECURITY | HIGH | A02:2021-Cryptographic Failures | CWE-330 | Predictable PRNGs (`java.util.Random`, `Math.random()`) for security tokens, session keys, or visitor access PINs. |
| `CR-SEC-009` | Weak Cryptographic Hash Function | SECURITY | HIGH | A02:2021-Cryptographic Failures | CWE-328 | Obsolete hashing algorithms (`MD5`, `MD2`, `SHA-1`) initialized in `MessageDigest.getInstance(...)`. |
| `CR-SEC-013` | Hardcoded JSON Web Token (JWT) | SECURITY | HIGH | A07:2021-Identification & Auth | CWE-798 | Hardcoded JWT authorization tokens (`eyJhbGci...`) in source code, configuration files, or database seed scripts. |
| `CR-EDGE-001` | Unauthenticated Serverless Edge Function | SECURITY | HIGH | A07:2021-Identification & Auth | CWE-306 | Supabase/Deno Edge Functions performing mutating operations without functional caller auth (`headers.get('authorization')` or `auth.getUser`). |
| `CR-ARCH-001` | Dev Middleware Production Trap | ARCHITECTURE | HIGH | Clean Architecture | CWE-1068 | Development server middleware route handlers (e.g. Vite `configureServer`) that result in 404 traps when built for production. |
| `CR-AUTH-001` | Missing Access Control on Endpoints | SECURITY | HIGH | A01:2021-Broken Access Control | CWE-862 | HTTP controller endpoints lacking authorization annotations (`@PreAuthorize`, `@Secured`, `@RolesAllowed`). |
| `CR-XSS-001` | Cross-Site Scripting in Controllers | SECURITY | HIGH | A03:2021-Injection | CWE-79 | Unescaped user input echoed directly into HTTP responses, raw HTML templates, or `@ResponseBody` payloads. |
| `CR-PASS-001` | Weak Password Hashing Algorithm | SECURITY | HIGH | A02:2021-Cryptographic Failures | CWE-328 | Utilization of obsolete cryptographic hashing algorithms (`MD5`, `SHA-1`) for password storage or verification. |
| `CR-OPS-003` | Unbounded Thread Pool Construction | OPERATIONS | HIGH | Concurrency Safety | CWE-400 | Instantiation of `Executors.newCachedThreadPool()` risking OS thread starvation and Out-of-Memory crashes. |
| `CR-CRYPTO-001`| Insecure Cryptography / Weak PRNG | SECURITY | MEDIUM | A02:2021-Cryptographic Failures | CWE-327 | Use of `DES`, `3DES`, `AES/ECB` cipher modes, or non-cryptographic pseudo-random number generators. |
| `CR-SEC-008` | Hardcoded Internal IP Address | SECURITY | MEDIUM | A05:2021-Security Misconfiguration | CWE-668 | Embedded RFC 1918 private IPv4 addresses (`10.x`, `192.168.x`, `172.16-31.x`) exposing internal infrastructure topology. |
| `CR-CONFIG-001`| Insecure Permissive CORS | SECURITY | MEDIUM | A05:2021-Security Misconfiguration | CWE-942 | Wildcard CORS configuration (`allowedOrigins("*")` or `allowedOriginPatterns("*")`) paired with credential support. |
| `CR-DEP-001` | Outdated / Vulnerable Dependency | SECURITY | MEDIUM | A06:2021-Vulnerable Components | CWE-1395 | Detection of obsolete or known-vulnerable dependencies declared in `pom.xml` or `package.json`. |
| `CR-LOG-001` | Sensitive Data Logging | SECURITY | MEDIUM | A09:2021-Security Logging & Monitoring | CWE-532 | Passing sensitive variable names (passwords, tokens, credentials, SSNs) directly into logger method invocations. |
| `CR-PERF-001` | Quadratic String Concatenation in Loops| PERFORMANCE | MEDIUM | Resource Management | CWE-400 | String `+=` concatenation inside loop bodies causing $O(N^2)$ memory re-allocations instead of using `StringBuilder`. |
| `CR-QUAL-001` | High Cyclomatic Complexity | QUALITY | MEDIUM | Maintainability | CWE-1074 | Methods exhibiting cyclomatic complexity score $CC > 15$, signaling high maintenance cost and defect propensity. |
| `CR-QUAL-002` | Long Method Code Smell | QUALITY | LOW | Clean Architecture | CWE-1075 | Monolithic method bodies spanning more than 50 executable lines of code. |
| `CR-QUAL-003` | Deep Control Flow Nesting | QUALITY | LOW | Code Readability | CWE-1075 | AST block statements nested deeper than 4 levels (`if/for/while/try`). |
| `CR-QUAL-004` | Duplicate Logic Blocks | QUALITY | LOW | DRY Principle | CWE-1041 | Substantial identical AST token sequences appearing across multiple functions or classes. |
| `CR-QUAL-005` | Direct Controller Persistence Access | QUALITY | MEDIUM | Layered Architecture | CWE-1068 | Direct autowiring or invocation of `Repository` or `EntityManager` instances inside `@Controller` classes. |
| `CR-QUAL-006` | Swallowed / Broad Exception Catch | QUALITY | MEDIUM | Robust Error Handling | CWE-390 | Empty catch blocks or catching raw `Exception`/`Throwable` without re-throwing or structured logging. |
| `CR-OPS-002` | Unstructured Request Logging | OPERATIONS | LOW | Observability | CWE-778 | Controller methods performing ingress mutations without request contextual correlation logging. |
| `CR-OPS-004` | Missing Input Validation | OPERATIONS | MEDIUM | Defensive Coding | CWE-20 | Missing `@Valid` or `@Validated` annotations on `@RequestBody` parameters in mutating endpoints. |
| `CR-MULTI-001` | Universal Polyglot Security Scan | UNIVERSAL | HIGH | Multi-Language Security | CWE-699 | Polyglot fallback engine scanning non-Java assets (TypeScript, Python, Go, PHP, C#) for hardcoded secrets and SQLi. |
| `CR-XXE-001` | XML External Entity (XXE) Injection | SECURITY | HIGH | A05:2021-Security Misconfiguration | CWE-611 | XML parser factories initialized without explicit restriction of DOCTYPE declarations or external general entities. |
| `CR-SSTI-001` | Server-Side Template Injection | SECURITY | CRITICAL | A03:2021-Injection | CWE-1336 | Dynamic user input concatenated into template engines (Jinja2, FreeMarker, Velocity, Handlebars), enabling RCE. |
| `CR-JWT-001` | Insecure JWT Signature / None Algorithm | SECURITY | CRITICAL | A02:2021-Cryptographic Failures | CWE-347 | Acceptance of the insecure 'none' algorithm or parsing tokens via `parseClaimsJwt()` without signature validation. |
| `CR-REDOS-001` | Regular Expression Denial of Service | SECURITY | HIGH | A06:2021-Vulnerable Components | CWE-1333 | Catastrophic polynomial or exponential backtracking patterns (e.g. `(a+)+`) in compiled regular expressions. |
| `CR-RSC-001` | Unauthenticated Next.js Server Action | SECURITY | HIGH | A01:2021-Broken Access Control | CWE-306 | Exported Next.js `'use server'` Server Actions performing state mutations without verifying caller session authentication. |
| `CR-CRYPTO-002`| Insecure Cipher Mode (ECB) & Static IV | SECURITY | HIGH | A02:2021-Cryptographic Failures | CWE-326 | Detection of `AES/ECB` unauthenticated mode, static zeroed IVs, and short RSA key generation (< 2048 bits). |
| `CR-IAC-007` | Overly Permissive Cloud IAM Wildcard Policy | SECURITY | CRITICAL | A01:2021-Broken Access Control | CWE-732 | IAM policies granting wildcard actions (`Action: "*"`) across cloud service APIs, violating Least Privilege. |
| `CR-IAC-008` | Public Cloud Storage Bucket Exposure | SECURITY | CRITICAL | A05:2021-Security Misconfiguration | CWE-284 | Cloud storage configurations with public-read ACLs or disabled S3 Block Public Access controls. |
| `CR-LLM-003` | Insecure Autonomous AI Agent Tool Execution | SECURITY | CRITICAL | LLM07:2025-Insecure Plugin Design | CWE-74 | AI agent frameworks binding model outputs directly into system shells or execution REPLs without human confirmation. |
| `CR-GRAPHQL-001` | GraphQL Query Depth Limiting & Introspection | SECURITY | HIGH | A04:2021-Insecure Design | CWE-770 | Flags GraphQL servers lacking maximum query depth validation (DoS risk) or exposing schema introspection in production. |
| `CR-WEBSOCKET-001`| Insecure WebSocket Origin Validation (CSWSH) | SECURITY | HIGH | A01:2021-Broken Access Control | CWE-1385 | Detects WebSocket handlers accepting connections from wildcard origins (`*`), enabling Cross-Site WebSocket Hijacking. |
| `CR-GRPC-001` | gRPC Plaintext Channel & Insecure Credentials | SECURITY | HIGH | A02:2021-Cryptographic Failures | CWE-319 | Detects gRPC channels initialized via `usePlaintext()` or `insecure.NewCredentials()` transmitting payloads without TLS. |
| `CR-REDIS-001` | Redis Command & Lua Script Injection | SECURITY | HIGH | A03:2021-Injection | CWE-94 | Detects dynamic string concatenation into Redis `eval()` or `evalsha()` enabling cache poisoning and Lua escapes. |
| `CR-NOSQL-001` | NoSQL Operator Injection & $where Execution | SECURITY | CRITICAL | A03:2021-Injection | CWE-943 | Flags raw `req.body` passed directly to NoSQL queries allowing query operator bypass (`{"$ne": null}`) or dynamic `$where` evaluation. |
| `CR-RACE-001` | Time-of-Check to Time-of-Use (TOCTOU) | SECURITY | MEDIUM | A04:2021-Insecure Design | CWE-367 | Detects non-atomic file presence checks immediately preceding operations without locks or atomic primitives. |
| `CR-MEMORY-001` | Unclosed Stream & Native Resource Leak | QUALITY | MEDIUM | Resource Management | CWE-775 | Detects AutoCloseable streams or buffers instantiated outside try-with-resources blocks, risking descriptor leaks. |
| `CR-DEAD-001` | Dead Code & Unreachable Branch Detection | QUALITY | LOW | Clean Architecture | CWE-561 | Detects statements placed after unconditional returns/throws, `if (false)` clauses, and uninvoked private methods. |
| `CR-K8S-001` | Kubernetes HostPath Mount Node Escapes | SECURITY | CRITICAL | A05:2021-Security Misconfiguration | CWE-284 | Detects hostPath mounts targeting sensitive worker node paths (`/var/run/docker.sock`, `/etc`), risking node escape. |
| `CR-HELM-001` | Hardcoded Secrets in Helm Chart Values | SECURITY | HIGH | A02:2021-Cryptographic Failures | CWE-312 | Detects plaintext database credentials and tokens committed into Helm `values.yaml` files. |
| `CR-SUPPLY-001` | Dependency Confusion & Insecure Registry | SECURITY | HIGH | A06:2021-Vulnerable Components | CWE-829 | Flags pip or npm configs using `extra-index-url` with public registries, exposing builds to malicious package substitution. |
| `CR-HTTP-001` | HTTP Request Smuggling & Hop-by-Hop | SECURITY | CRITICAL | A04:2021-Insecure Design | CWE-444 | Ambiguous Transfer-Encoding vs Content-Length or proxying hop-by-hop Connection headers leading to front-end desync. |
| `CR-PROTO-001` | Server-Side Prototype Pollution | SECURITY | HIGH | A03:2021-Injection | CWE-1321 | Unsanitized JSON revivers, lodash merge, or recursive object assignment allowing global Object.prototype mutation and RCE. |
| `CR-OAUTH-001` | OAuth2 Open Redirect & Missing PKCE | SECURITY | HIGH | A01:2021-Broken Access Control | CWE-601 | OAuth2 flows without PKCE code_challenge or validating redirect_uri with wildcards, permitting token theft. |
| `CR-DESER-002` | Polyglot Deserialization (Python/Node) | SECURITY | CRITICAL | A08:2021-Software and Data Integrity | CWE-502 | Insecure Python `pickle.loads` or `yaml.load` without SafeLoader, and Node.js `node-serialize` unserialize. |
| `CR-CORS-002` | Insecure CORS Origin & Credential Leak | SECURITY | HIGH | A01:2021-Broken Access Control | CWE-942 | Dynamic reflection of incoming Origin header combined with `Allow-Credentials: true` or weak origin substring checks. |
| `CR-K8S-002` | Kubernetes Secrets in Environment Variables | SECURITY | MEDIUM | A05:2021-Security Misconfiguration | CWE-526 | Secrets exposed to container environment variables leaking via crash dumps, child processes, and `/proc/$PID/environ`. |
| `CR-IAC-009` | Dockerfile SUID Escalation & Sudo | SECURITY | HIGH | A05:2021-Security Misconfiguration | CWE-250 | Setting SUID/SGID bits (`chmod +s`) or installing the `sudo` binary inside container images. |
| `CR-IAC-010` | Terraform RDS Unencrypted & KMS Rotation | SECURITY | HIGH | A02:2021-Cryptographic Failures | CWE-311 | Terraform `aws_db_instance` with `storage_encrypted = false` or `aws_kms_key` with automatic rotation disabled. |
| `CR-IAC-011` | S3 Public Website & CloudFront HTTP | SECURITY | HIGH | A02:2021-Cryptographic Failures | CWE-319 | CloudFront `viewer_protocol_policy = "allow-all"` permitting plain HTTP, or S3 public-read bucket ACLs. |
| `CR-CICD-001` | CI/CD Pipeline Context Script Injection | SECURITY | CRITICAL | A03:2021-Injection | CWE-94 | Direct interpolation of untrusted `${{ github.event... }}` contexts into workflow shell scripts. |
| `CR-ARCH-002` | Architectural Layer Boundary Inversion | QUALITY | MEDIUM | Clean Architecture | CWE-1061 | Presentation layer Controllers directly injecting database Repositories or DAOs, bypassing domain Services. |
| `CR-THREAD-001` | ThreadLocal Context Leakage | SECURITY | HIGH | A04:2021-Insecure Design | CWE-404 | ThreadLocal variables in thread-pooled web containers lacking explicit `.remove()` in finally blocks. |
| `CR-SSRF-002` | Cloud Metadata IMDSv1 Exposure | SECURITY | CRITICAL | A10:2021-SSRF | CWE-918 | Direct link-local metadata IP (`169.254.169.254`) references and Terraform `http_tokens = "optional"` settings. |
| `CR-S3-002` | Terraform S3 Missing Encryption | SECURITY | HIGH | A02:2021-Cryptographic Failures | CWE-311 | Terraform `aws_s3_bucket` declarations lacking explicit server-side KMS/AES256 encryption blocks. |
| `CR-GHA-002` | Unpinned Third-Party GitHub Action | SECURITY | HIGH | A08:2021-Software and Data Integrity | CWE-829 | Workflows using mutable tags (`@v2`, `@main`) on third-party actions instead of immutable 40-char commit SHAs. |
| `CR-JWT-002` | Weak JWT HMAC Signing Secret | SECURITY | CRITICAL | A02:2021-Cryptographic Failures | CWE-321 | Predictable hardcoded dictionary literals (`"secret"`, `"changeme"`) used in JWT token signing calls. |

---

## 📐 5. Explainable Scoring Mathematics

Codexa replaces arbitrary letter grades with rigorous, explainable mathematical formulas:

### A. Finding Priority Score ($P$)
Every finding is assigned an individual Priority Score ($P$) between $0.00$ and $1.00$:

$$P = W_{\text{severity}} \times W_{\text{confidence}} \times W_{\text{exploitability}} \times W_{\text{impact}}$$

#### Weights Matrix
- **Severity Weight ($W_s$)**:
  - `CRITICAL`: **1.00**
  - `HIGH`: **0.80**
  - `MEDIUM`: **0.50**
  - `LOW`: **0.20**
- **Confidence Weight ($W_c$)**:
  - `CONFIRMED`: **1.00** (Direct AST match, e.g. `Runtime.exec` with variable)
  - `HIGH`: **0.80**
  - `MEDIUM`: **0.60**
  - `SUSPECTED`: **0.40** (Pattern heuristic)
- **Exploitability ($W_e$)**: Scaled $0.10 - 1.00$ based on proximity to external HTTP ingress vectors.
- **Impact ($W_i$)**: Scaled $0.10 - 1.00$ based on potential blast radius (Remote Code Execution = 1.00, Information Leak = 0.50, Formatting = 0.10).

---

### B. Production Readiness Score (0–100)
The overall Production Readiness Score is a weighted composite of three core operational pillars:

$$\text{Readiness Score} = (\text{Security Score} \times 0.60) + (\text{Quality Score} \times 0.25) + (\text{Operations Score} \times 0.15)$$

#### Deductions by Severity
- **Security Pillar (Base 100)**:
  - `CRITICAL` finding: **-30.0 points**
  - `HIGH` finding: **-15.0 points**
  - `MEDIUM` finding: **-8.0 points**
  - `LOW` finding: **-2.0 points**
- **Code Quality Pillar (Base 100)**:
  - `HIGH` defect ($CC > 25$): **-20.0 points**
  - `MEDIUM` defect ($CC > 15$, nesting $> 4$): **-10.0 points**
  - `LOW` defect (long method, style): **-3.0 points**
- **Operations Pillar (Base 100)**:
  - `HIGH` risk (missing auth, unvalidated body): **-15.0 points**
  - `MEDIUM` risk (suboptimal logging): **-8.0 points**
  - `LOW` risk (minor config deviation): **-2.0 points**

---

### C. Maintainability Index & Architectural Health
- **Maintainability Index (0–100)**:
  $$\text{Penalty} = (0.70 \times \text{QualityPenalty}) + (0.40 \times \text{OperationsPenalty}) + (1.20 \times \text{FindingCount})$$
  $$\text{Maintainability Index} = \max(0, \min(100, 100 - \text{Penalty}))$$
- **Architectural Health (0–100)**:
  Isolates layer bleeding (`CR-QUAL-005`), God classes, and cyclic controller dependencies:
  $$\text{Architectural Health} = \max(0, \min(100, 100 - (12.0 \times \text{ArchViolations}) - 0.40 \times \text{QualityPenalty}))$$

---

### D. Hard Production Verdict Overrides

To prevent unsafe code from passing on high quality scores alone, Codexa enforces **Hard Verdict Overrides**:

| Condition | Verdict | Score Cap | Meaning |
| :--- | :--- | :--- | :--- |
| Any `CRITICAL` finding present | **`NOT_READY`** | $\le 40$ | Blocked. Exploitable vulnerability present (e.g. SQLi, RCE, Insecure Deserialization). Must be remediated before deployment. |
| Any `HIGH` finding present | **`NEEDS_URGENT_FIXES`** | $\le 65$ | Warning. Significant security risk (e.g. SSRF, Path Traversal, Hardcoded Keys) requiring review. |
| Only `MEDIUM` / `LOW` findings | **`REVIEW_RECOMMENDED`** | $66 - 79$ | Advisory. Code is deployable with technical debt remediation planned. |
| Zero Critical/High, clean scan | **`REVIEW_COMPLETE`** | $80 - 100$ | Passed. Repository meets enterprise pre-deployment security and maintainability standards. |

---

## 🤖 6. AI & Deterministic Remediation Engine

Codexa provides dual-path remediation: advanced generative AI patches paired with instant, deterministic offline fallbacks.

```
                  ┌─────────────────────────────────────┐
                  │      Finding Remediation Request    │
                  └──────────────────┬──────────────────┘
                                     │
                        [ In-Flight Secret Masking ]
                        (AWS, Tokens, Keys -> [REDACTED])
                                     │
                        [ AI Service Check & Circuit ]
                                     │
                    ┌────────────────┴────────────────┐
                    │ Online                          │ Offline / Unreachable
                    ▼                                 ▼
    ┌───────────────────────────────┐ ┌───────────────────────────────┐
    │   NVIDIA Nemotron via         │ │   Deterministic Remediation   │
    │   OpenRouter API              │ │   Template Engine             │
    │   (nemotron-3-ultra-550b)     │ │   (Zero Cost, 0ms Latency)    │
    └───────────────┬───────────────┘ └───────────────┬───────────────┘
                    │                                 │
                    └────────────────┬────────────────┘
                                     ▼
                      [ Git-Style Side-by-Side Diff ]
                      [ 1-Click Copy Patch Action   ]
```

### In-Flight Secret Masking
Before any code context is transmitted to external AI endpoints, Codexa runs in-flight sanitization:
- High-entropy tokens (`AKIA...`, `ghp_...`, `Bearer eyJ...`, `sk-proj-...`) are replaced with `[REDACTED_SECRET]`.
- Database connection strings with inline passwords are sanitized to `user:***@host:port/db`.
- Internal RFC 1918 IP addresses and private domain names are masked to prevent infrastructure disclosure.

### Dual-Path Remediation Generation
1. **Cloud AI Provider**: Integrates with OpenRouter API using NVIDIA Nemotron (`nvidia/nemotron-3-ultra-550b-a55b:free` with automatic fallback to `nvidia/nemotron-3.5-lightning:free`). Produces contextual, production-grade refactoring explanations.
2. **Deterministic Offline Fallback Engine**: If the AI API is disabled, unconfigured, or times out (>30s), Codexa automatically injects tested, deterministic remediation code patches with zero downtime and zero cost.

---

## 🔒 7. Platform Security & Defense-in-Depth

Codexa is hardened to inspect untrusted and hostile codebases safely:

| Security Domain | Defense Mechanism | Implementation Detail |
| :--- | :--- | :--- |
| **Zip Slip Defense** | Canonical Path Confinement | Every ZIP entry target path is resolved against `.toRealPath()` / `getCanonicalPath()` to ensure it strictly resides inside the isolated staging root. Entries containing `../` or absolute root escapes throw an immediate `400 Bad Request`. |
| **SSRF Prevention** | Protocol & Address Whitelisting | Remote repository cloning permits only `https://` schemes targeting verified hosts (`github.com`, `api.github.com`). Resolves DNS to reject loopback (`127.0.0.1`), RFC 1918 private ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and AWS/GCP cloud metadata (`169.254.169.254`). |
| **DoS Protection** | Token Bucket Rate Limiting | In-memory token bucket sliding window per client IP address. Validates trusted proxies (`X-Forwarded-For`) to prevent spoofing. Defaults to 60 requests/min. |
| **API Authentication** | Constant-Time Token Filter | When enabled (`CODEXA_API_KEY`), protected analysis endpoints enforce `MessageDigest.isEqual()` constant-time validation to eliminate timing attack vectors. |
| **Container Hardening** | Unprivileged Execution | Docker container executes under dedicated non-root user `USER codexa` (UID 10001). Write access restricted strictly to `/app/.staging` and `/tmp`. |
| **HTTP Security Headers** | OWASP Recommended Headers | Enforces `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`. |
| **Fail-Fast Production** | Database Credential Guard | In `prod` profile, default passwords (`sa`, `admin`, `password`) trigger immediate startup termination. Production requires explicit PostgreSQL credentials and Flyway migrations. |

---

## 💻 8. Interactive 5-Tab Dashboard & Mobile Client

The Codexa web client (React 18 + Vite 5 + Tailwind CSS) provides a comprehensive 5-tab interface:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  Codexa Audit Dashboard: my-enterprise-service (Job: 7adcbfd0-6de6)                    │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [ Tab 1: Overview ] [ Tab 2: Findings ] [ Tab 3: White-Box ] [ Tab 4: Attack Surface ] [ Tab 5: OWASP ] │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

1. **Tab 1: Executive Overview**:
   - Production readiness verdict badge (`NOT_READY`, `NEEDS_URGENT_FIXES`, `REVIEW_COMPLETE`).
   - Circular score gauge meters (Overall, Security, Quality, Operations).
   - 5-Dimension scorecard with Maintainability Index and Architectural Health.
   - Stacked code composition bar showing percentage breakdown of Java, TypeScript, Python, SQL, and Config lines.
   - Pre-deployment readiness checklist with pass/fail indicators.

2. **Tab 2: Findings & Triage**:
   - Multi-parameter filter bar (Severity, Category, Confidence, Text Search).
   - Interactive repository file tree explorer showing finding density per directory.
   - Expandable finding cards with line numbers, code snippets, and masked evidence.
   - Side-by-side git-style code diff showing original code vs remediated code.
   - 1-click **"Copy Remediation Patch"** button.

3. **Tab 3: White-Box AST Code Audit**:
   - Average and peak cyclomatic complexity meters.
   - Maximum AST control-flow nesting depth indicator.
   - Structural tallies: total classes, interfaces, methods, fields, and executable LOC.
   - **Top Complex Files Refactoring Leaderboard**: table ranking files by cyclomatic complexity with line counts and direct remediation suggestions.

4. **Tab 4: Black-Box Attack Surface**:
   - Complete inventory of exposed HTTP routes across controllers.
   - HTTP method badges (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`).
   - Parameter extraction lists (path parameters, query parameters, request bodies).
   - Access control boundary verification status (Protected with `@PreAuthorize` vs Publicly Exposed).
   - Attack surface risk rating per endpoint with perimeter status summary.

5. **Tab 5: OWASP & Compliance Matrix**:
   - Visual distribution of findings mapped across the **OWASP Top 10 (2021)** categories.
   - MITRE CWE alignment and regulatory compliance posture summary.

### Cross-Platform Mobile Client (Capacitor Android)
Codexa includes native Android build support via `@capacitor/android`. The mobile client includes an optimized bottom navigation dock with `env(safe-area-inset-bottom)` safe-area padding and gesture-friendly cards.

---

## 📑 9. Multi-Format Export Engine

Codexa enables compliance archiving and CI/CD integration through 4 dedicated export formats:

```bash
# 1. Download complete machine-readable JSON
curl -O http://localhost:8080/api/v1/analyses/{jobId}/export?format=json

# 2. Download styled HTML report (with print-to-PDF styles)
curl -O http://localhost:8080/api/v1/analyses/{jobId}/export?format=html

# 3. Download Markdown audit summary (ideal for GitHub PR comments)
curl -O http://localhost:8080/api/v1/analyses/{jobId}/export?format=markdown

# 4. View inline HTML report in browser
open http://localhost:8080/api/v1/analyses/{jobId}/report?format=html&view=true
```

- **Executive PDF Report**: Triggered via the browser print dialog (`window.print()`) using embedded `@media print` CSS rules that render clean page breaks, monochrome charts, and formal audit headers.
- **Machine-Readable JSON**: Complete structured payload including all metrics, findings, diagnostics, and file trees for automated CI pipeline policy checks.
- **Markdown Audit Report**: Formatted markdown table with executive summaries, finding listings, and collapsible diff blocks ready to post as PR review comments.
- **Standalone HTML**: Self-contained HTML file viewable offline without external CDN dependencies.

---

## 📡 10. Complete REST API Reference

All endpoints are documented with OpenAPI 3.0 at `/api-docs` and interactive Swagger UI at `/swagger-ui.html`.

### Endpoints Overview

| Method | Path | Description | Key Parameters / Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/analyses/zip` | Upload and analyze a ZIP archive (up to 3.0 GB) | `multipart/form-data` with `file` part |
| `POST` | `/api/v1/analyses/github` | Clone and analyze a public GitHub repository | `application/json`: `{"githubUrl": "https://github.com/org/repo"}` |
| `GET` | `/api/v1/analyses/{jobId}` | Retrieve job summary, score breakdown, and top action items | Path: `jobId` (UUID) |
| `GET` | `/api/v1/analyses/{jobId}/findings` | Retrieve paginated and filtered findings | Query: `category`, `severity`, `confidence`, `search`, `page`, `size` |
| `GET` | `/api/v1/analyses/{jobId}/report` | Retrieve or view formatted report | Query: `format` (`json`\|`html`\|`markdown`\|`csv`), `view` (`true`\|`false`) |
| `GET` | `/api/v1/analyses/{jobId}/export` | Download report attachment | Query: `format` (`json`\|`html`\|`markdown`\|`csv`) |
| `GET` | `/api/v1/analyses/config/limits` | Retrieve active ingestion size and count limits | None |
| `GET` | `/api/health` | Service health status check | None |

### Example cURL Commands

#### 1. Analyze a Public GitHub Repository
```bash
curl -X POST http://localhost:8080/api/v1/analyses/github \
  -H "Content-Type: application/json" \
  -d '{"githubUrl": "https://github.com/spring-projects/spring-petclinic"}'
```

#### 2. Upload a 3 GB ZIP Archive
```bash
curl -X POST http://localhost:8080/api/v1/analyses/zip \
  -F "file=@large-enterprise-repo.zip"
```

#### 3. Fetch Paginated Critical Findings
```bash
curl "http://localhost:8080/api/v1/analyses/7adcbfd0-6de6-4895-a263-c158eeba8259/findings?severity=CRITICAL&page=0&size=10"
```

---

## ⚡ 11. Codexa High-Throughput Autonomous CLI

Codexa includes an ultra-fast, zero-dependency Node.js CLI binary designed for local terminal development, developer pre-commit hooks, and CI/CD pull request gating.

### CLI Key Capabilities
- 🚀 **Multi-Threaded Worker Pool**: Concurrent file analysis distributed across CPU worker lanes with real-time throughput metrics.
- 🎯 **OASIS SARIF v2.1.0 Ready**: Native output compatible with GitHub Code Scanning alerts, GitLab SAST, and DefectDojo.
- 📦 **CycloneDX v1.5 SBOM**: Automated Software Bill of Materials generation with component dependency trees.
- ⚖️ **OSS License Compliance**: Detects and enforces licensing policies against GPL-2.0, GPL-3.0, and AGPL copyleft contamination.
- 🕒 **Git Blame Vulnerability Age Attribution**: Traces commit author, commit SHA, and age in days for every security finding.
- 🛡️ **In-Source Suppressions**: Support for `// codexa-ignore CR-RULE-ID: reason` comments and `.codexaignore` configuration files.
- 🖥️ **Interactive OLED TUI Triage**: Terminal-native drill-down mode for reviewing code evidence and remediation plans.
- 🔧 **Deterministic In-Place Autofix**: Safe 1-click refactoring patches applied directly to source files.

### CLI Usage Commands
```bash
# Scan current directory with terminal summary
codexa scan .

# Scan large monorepo with 8 parallel worker lanes and SARIF output
codexa scan /path/to/repo --workers 8 --format sarif --out codexa-results.sarif

# Enforce CI policy gates (fail build if score < 85 or critical findings > 0)
codexa scan . --min-score 85 --max-critical 0

# Interactive terminal vulnerability triage
codexa triage .

# Audit open-source dependencies for strong copyleft licenses (GPL/AGPL)
codexa licenses .

# Generate CycloneDX v1.5 Software Bill of Materials (SBOM)
codexa sbom . --out bom.json

# Apply automated in-place deterministic code fixes
codexa fix . --rule CR-RAND-001
```

### CLI Quick Reference Cheat Sheet
| Use Case | Command Example | Key Flags |
| :--- | :--- | :--- |
| **Local Pre-commit** | `codexa scan .` | `-q` (quiet), `--fail-on high`, `--rule`, `--exclude-rule` |
| **CI SARIF Upload** | `codexa scan . --format sarif --output results.sarif` | `--format`, `--output`, `--workers` |
| **CI JUnit Report** | `codexa scan . --format junit --output junit.xml` | `--format junit`, `--fail-on high` |
| **GitHub PR Comment** | `codexa scan . --format markdown` | `--format markdown` |
| **Audit Log Export** | `codexa scan . --format csv --output audit.csv` | `--format csv` |
| **Interactive Triage**| `codexa triage .` | Arrow navigation, drill-down cards |
| **SBOM Generation** | `codexa sbom . --format cyclonedx --output bom.json` | CycloneDX v1.5 JSON (`package.json` / `requirements.txt`) |
| **OSS Compliance** | `codexa licenses .` | GPL/AGPL copyleft detection |

---

## ⚙️ 12. Configuration & Environment Variables

All settings can be customized in [`backend/src/main/resources/application.yml`](backend/src/main/resources/application.yml) or overridden with environment variables:

| Environment Variable | Default Value | Description |
| :--- | :--- | :--- |
| `CODEXA_AI_ENABLED` | `true` | Enables or disables the cloud AI remediation engine. |
| `OPENROUTER_API_KEY` | *(None)* | API key for OpenRouter AI services. |
| `CODEXA_AI_MODEL` | `nvidia/nemotron-3-ultra-550b-a55b:free` | Primary LLM model for remediation generation. |
| `CODEXA_AI_FALLBACK_MODEL` | `nvidia/nemotron-3.5-lightning:free` | Fallback LLM model if primary is throttled. |
| `CODEXA_API_KEY` | *(Empty / Disabled)* | Optional API key enforcing constant-time auth on analysis routes. |
| `CODEXA_ALLOWED_ORIGINS` | `http://localhost:5173,https://codexa-ye85.onrender.com` | Comma-separated list of allowed CORS origins. |
| `CODEXA_RATE_LIMIT_ENABLED`| `true` | Enables or disables the IP token bucket rate limiter. |
| `CODEXA_RATE_LIMIT_RPM` | `60` | Maximum requests per minute per IP. |
| `CODEXA_TRUSTED_PROXIES` | *(Empty)* | Comma-separated CIDR/IP list of trusted reverse proxies. |
| `GITHUB_TOKEN` | *(Optional)* | Personal access token to bypass GitHub API rate limits on public cloning. |
| `SPRING_PROFILES_ACTIVE` | `dev` | Active Spring profile (`dev` for in-memory H2, `prod` for PostgreSQL). |
| `SPRING_DATASOURCE_URL` | *(PostgreSQL URL in prod)* | Database JDBC connection string. |
| `SPRING_DATASOURCE_USERNAME`| *(Required in prod)* | Database user. |
| `SPRING_DATASOURCE_PASSWORD`| *(Required in prod)* | Database password. |

---

## 🚀 12. Quick Start & Deployment Guide

### Prerequisites
- **Java**: OpenJDK 17 or 21
- **Node.js**: 18.x or 20.x with `npm`
- **Maven**: 3.9+
- **Docker** (Optional, for containerized deployment)

### Local Development Setup

#### 1. Clone the Repository
```bash
git clone https://github.com/Codewithjainam7/Codexa.git
cd Codexa
```

#### 2. Start the Spring Boot Backend
```bash
cd backend
mvn clean test
mvn spring-boot:run
```
The backend starts on `http://localhost:8080`. Swagger documentation is available at `http://localhost:8080/swagger-ui.html`.

#### 3. Start the React + Vite Frontend
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` to access the interactive Codexa dashboard.

---

### Docker Deployment

Codexa includes a hardened multi-stage Dockerfile that builds both the React frontend and Spring Boot backend into a single self-contained container:

```bash
# Build the production Docker image
docker build -t codexa:latest .

# Run container with unprivileged user on port 8080
docker run -d \
  -p 8080:8080 \
  -e OPENROUTER_API_KEY="your-openrouter-key" \
  --name codexa-app \
  codexa:latest
```

---

## 🧪 13. Testing, Verification & Quality Assurance

Codexa enforces strict quality controls across both backend and frontend:

- **Backend Unit & Integration Tests**: 152 passing tests (100% pass rate across all security rules, AST engines, and filters).
  ```bash
  cd backend && mvn test -Djacoco.skip=true -Ddependency-check.skip=true
  ```
- **Code Coverage with JaCoCo**:
  ```bash
  cd backend && mvn jacoco:report
  ```
- **OWASP Dependency-Check**:
  ```bash
  cd backend && mvn org.owasp:dependency-check-maven:check
  ```
- **Frontend Build & Linter**:
  ```bash
  cd frontend && npm run build
  ```

---

## 📚 14. Deep Documentation Directory

For comprehensive guides and specifications, visit the **[Master Documentation Index](docs/INDEX.md)** or explore key sections:

- **[Master Documentation Index](docs/INDEX.md)**: Full navigation matrix across all 140+ guides, benchmarks, and runbooks.
- **[Architecture Decision Records (ADRs)](docs/adr/README.md)**: Documented architectural choices (Loom, Tree-sitter, SQLite WAL, SARIF).
- [Pipeline Stages & Throughput Architecture](docs/architecture/pipeline-stages.md)
- [Scoring Formula & Deduction Weights](docs/architecture/scoring-formula.md)
- [Multi-Language Engine Specifications](docs/architecture/multi-language-engine.md)
- [AI Remediation & Offline Fallback Routing](docs/architecture/ai-fallback-routing.md)
- [Threat Model & Security Boundary Analysis](docs/security/threat-model.md)
- [SSRF Defense Architecture](docs/security/ssrf-defense.md)
- [Zip Slip Protection Specifications](docs/security/zip-slip-protection.md)
- [Secret Masking & In-Flight Token Sanitization](docs/security/secret-masking-specs.md)
- [Docker Production Setup](docs/deployment/docker-setup.md)
- [Production Deployment Checklist](docs/deployment/production-checklist.md)

---

## 📄 15. License & Governance

- **License**: Licensed under the [Apache License, Version 2.0](LICENSE).
- **Security Disclosures**: Please report security concerns following the instructions in [SECURITY.md](SECURITY.md).
- **Contributing**: Developer guidelines, code style, and PR processes are detailed in [CONTRIBUTING.md](CONTRIBUTING.md).

### CR-SEC-009 & CR-SEC-010: Cryptographic Assurance
- **CR-SEC-009 (Weak Hash Algorithms):** Flags MD5, MD2, and SHA-1 in `MessageDigest.getInstance(...)`.
- **CR-SEC-010 (Disabled TLS Validation):** Flags empty `checkServerTrusted` and `checkClientTrusted` methods.

### CR-OPS-003, CR-QUAL-006 & CR-PERF-001: Operational & Performance Rules
- **CR-OPS-003 (Unbounded Thread Pool):** Flags `Executors.newCachedThreadPool()` that leads to thread starvation.
- **CR-QUAL-006 (Empty Catch Blocks):** Flags swallowed exceptions with zero statements.
- **CR-PERF-001 (String Concat in Loops):** Flags string `+=` in loop statements with quadratic memory growth.

### SARIF v2.1.0 GitHub Integration
Download report in SARIF format for direct upload to GitHub Security Code Scanning:
```bash
curl -s "http://localhost:8080/api/v1/analyses/{jobId}/report?format=sarif" -o results.sarif
```
