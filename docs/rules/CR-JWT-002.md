# CR-JWT-002: Weak or Hardcoded JWT Signing Secret

| Attribute | Details |
|---|---|
| **Rule ID** | `CR-JWT-002` |
| **Category** | Security |
| **Severity** | Critical |
| **Confidence** | High |
| **CWE** | [CWE-321: Use of Hard-coded Cryptographic Key](https://cwe.mitre.org/data/definitions/321.html) |
| **OWASP Top 10** | A02:2021 - Cryptographic Failures |

---

## Description
Signing JSON Web Tokens (JWT) with short, guessable dictionary strings (`secret`, `changeme`, `dev-secret`, `123456`) allows an attacker to crack the HMAC-SHA256 signing secret offline in milliseconds using `hashcat` or `jwt_tool`, and subsequently mint arbitrary forged identity tokens.

---

## Non-Compliant Code Example
```javascript
const token = jwt.sign({ userId: user.id, role: "admin" }, "secret", { expiresIn: "1h" });
```

---

## Compliant Solution
```javascript
const token = jwt.sign(
  { userId: user.id, role: user.role },
  process.env.JWT_RSA_PRIVATE_KEY,
  { algorithm: "RS256", expiresIn: "15m" }
);
```
