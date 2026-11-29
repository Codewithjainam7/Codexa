# GitHub Code Scanning & SARIF Integration

Codexa generates OASIS SARIF v2.1.0 reports for native ingestion into GitHub Security Alerts.

## Exporting SARIF from Codexa
```bash
curl -X GET "http://localhost:8080/api/v1/analyses/{jobId}/report?format=sarif" \
     -H "Accept: application/json" \
     -o codexa-results.sarif
```

## GitHub Actions Workflow Example
```yaml
name: "Codexa Security Scan"
on: [push, pull_request]

jobs:
  analyze:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run Codexa CLI / API
        run: |
          curl -F "file=@project.zip" http://codexa.local/api/v1/analyses/zip > job.json
          JOB_ID=$(jq -r .jobId job.json)
          curl "http://codexa.local/api/v1/analyses/$JOB_ID/report?format=sarif" > codexa.sarif
      - name: Upload SARIF to GitHub Code Scanning
        uses: github/codeql-action/upload-sarif@v3
        with:
          sarif_file: codexa.sarif
```

## CLI Multi-Format CI Exports (SARIF, JUnit XML & CycloneDX)
For standalone CI runners (GitHub Actions, Jenkins, GitLab CI), export findings and dependency inventories directly with the Codexa CLI:
```bash
# Generate OASIS SARIF v2.1.0 with parallel workers
codexa scan . --workers 4 --format sarif --output codexa-results.sarif

# Export JUnit XML test-suite report for Jenkins / GitLab JUnit views
codexa scan . --format junit --output codexa-junit.xml --fail-on high

# Export CycloneDX v1.5 SBOM from package.json or requirements.txt
codexa sbom . --format cyclonedx --output bom.cdx.json
```
