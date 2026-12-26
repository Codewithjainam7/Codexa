# CR-DOCKER-002: Dockerfile Runs Container as Root Without USER Instruction

- **Severity**: MEDIUM
- **Category**: SECURITY
- **CWE**: CWE-250

## Description
Flags Dockerfiles that do not specify a non-root `USER` instruction, leaving the container runtime executing as `root`.

## Remediation
Add a dedicated non-root user and switch to it via `USER appuser` before `CMD` or `ENTRYPOINT`.
