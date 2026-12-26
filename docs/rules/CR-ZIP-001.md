# CR-ZIP-001: Archive Extraction Path Traversal (Zip Slip)

- **Severity**: HIGH
- **Category**: SECURITY
- **CWE**: CWE-22

## Description
Detects archive extraction using `ZipEntry.getName()` or `zipfile.ZipFile.extractall()` without verifying that the canonical destination path remains inside the target directory.

## Remediation
Normalize the resolved output path and enforce `outPath.normalize().startsWith(destDir.normalize())`.
