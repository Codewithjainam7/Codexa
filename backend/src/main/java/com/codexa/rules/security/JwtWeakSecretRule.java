package com.codexa.rules.security;

import com.codexa.analysis.model.Category;
import com.codexa.analysis.model.Confidence;
import com.codexa.analysis.model.Severity;
import com.codexa.rules.api.AnalysisRule;
import com.codexa.rules.api.RuleContext;
import com.codexa.rules.api.RuleFinding;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * CR-JWT-002: Weak / Hardcoded JWT Signing Secret Literal.
 * Detects short or hardcoded HMAC signing secrets in jwt.sign(), Jwts.builder().signWith(), etc.
 */
@Component
public class JwtWeakSecretRule implements AnalysisRule {

    private static final Pattern WEAK_JWT_SIGN_PATTERN = Pattern.compile(
            "(?i)(?:jwt\\.sign|signWith|hmacShaKeyFor)\\s*\\([^)]*[\"'](?:secret|mysecret|changeme|password|123456|dev-secret|test-key|supersecret)[\"']"
    );

    @Override
    public String getRuleId() {
        return "CR-JWT-002";
    }

    @Override
    public String getName() {
        return "Weak or Hardcoded JWT Signing Secret";
    }

    @Override
    public Category getCategory() {
        return Category.SECURITY;
    }

    @Override
    public Severity getSeverity() {
        return Severity.CRITICAL;
    }

    @Override
    public Confidence getDefaultConfidence() {
        return Confidence.HIGH;
    }

    @Override
    public String getOwaspMapping() {
        return "A02:2021 - Cryptographic Failures";
    }

    @Override
    public boolean isRepositoryWide() {
        return true;
    }

    @Override
    public List<RuleFinding> evaluate(RuleContext context) {
        List<RuleFinding> findings = new ArrayList<>();
        Path stagingDir = context.getStagingDirectory();
        if (stagingDir == null || !Files.exists(stagingDir)) {
            return findings;
        }

        try (Stream<Path> stream = Files.walk(stagingDir)) {
            stream.filter(Files::isRegularFile).forEach(path -> {
                String name = path.getFileName().toString().toLowerCase();
                if (name.endsWith(".java") || name.endsWith(".js") || name.endsWith(".ts") || name.endsWith(".py")) {
                    try {
                        List<String> lines = Files.readAllLines(path);
                        String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                        for (int i = 0; i < lines.size(); i++) {
                            String line = lines.get(i);
                            if (WEAK_JWT_SIGN_PATTERN.matcher(line).find()) {
                                findings.add(RuleFinding.builder()
                                        .ruleId(getRuleId())
                                        .category(getCategory())
                                        .severity(getSeverity())
                                        .confidence(getDefaultConfidence())
                                        .title("Weak or Predictable JWT HMAC Signing Key Literal")
                                        .description("JWT signing function uses a short, hardcoded dictionary literal (`secret`, `changeme`, `dev-secret`). Attackers can offline brute-force the HMAC key and forge arbitrary admin JWT tokens.")
                                        .impact("Complete authentication bypass and impersonation of any user or administrator.")
                                        .remediation("Load a cryptographically random 256-bit+ key or asymmetric RS256/ES256 private key from a Secrets Manager or environment variable.")
                                        .suggestedFix("jwt.sign(payload, process.env.JWT_PRIVATE_KEY, { algorithm: 'RS256' })")
                                        .owaspMapping(getOwaspMapping())
                                        .filePath(relPath)
                                        .startLine(i + 1)
                                        .endLine(i + 1)
                                        .evidence(line.trim())
                                        .references(List.of("https://cwe.mitre.org/data/definitions/321.html"))
                                        .build());
                            }
                        }
                    } catch (Exception ignored) {
                    }
                }
            });
        } catch (IOException ignored) {
        }
        return findings;
    }
}
