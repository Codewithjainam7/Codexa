# CR-XPATH-001: XPath Expression Injection

- **Severity**: HIGH
- **Category**: SECURITY
- **CWE**: CWE-643

## Description
Flags `XPath.compile(...)` and `XPath.evaluate(...)` calls built by concatenating dynamic variables into XPath query strings.

## Remediation
Use `XPathVariableResolver` to bind variables safely instead of concatenating user input into XPath expressions.
