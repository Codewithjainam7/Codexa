# CR-SPEL-001: Spring Expression Language (SpEL) Injection

- **Severity**: CRITICAL
- **Category**: SECURITY
- **CWE**: CWE-917

## Description
Flags `SpelExpressionParser.parseExpression(...)` invocations that evaluate non-literal expressions without `SimpleEvaluationContext`.

## Remediation
Use `SimpleEvaluationContext.forReadOnlyDataBinding().build()` or avoid evaluating user-controlled strings as SpEL expressions.
