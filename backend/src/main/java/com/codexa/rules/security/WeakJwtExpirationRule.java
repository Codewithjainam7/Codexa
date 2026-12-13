package com.codexa.rules.security;

import com.codexa.analysis.model.Category;
import com.codexa.analysis.model.Confidence;
import com.codexa.analysis.model.Severity;
import com.codexa.rules.api.AnalysisRule;
import com.codexa.rules.api.RuleContext;
import com.codexa.rules.api.RuleFinding;
import com.codexa.security.ast.ParsedJavaFile;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * CR-CRYPTO-003: Detects JWT token builders omitting expiration bounds (setExpiration).
 */
@Component
public class WeakJwtExpirationRule implements AnalysisRule {

    private static final Pattern JWT_BUILDER = Pattern.compile(
            "Jwts\\.builder\\s*\\(\\)"
    );

    @Override
    public String getRuleId() {
        return "CR-CRYPTO-003";
    }

    @Override
    public String getName() {
        return "JWT Builder Missing Token Expiration Claim";
    }

    @Override
    public Category getCategory() {
        return Category.SECURITY;
    }

    @Override
    public Severity getSeverity() {
        return Severity.MEDIUM;
    }

    @Override
    public Confidence getDefaultConfidence() {
        return Confidence.MEDIUM;
    }

    @Override
    public String getOwaspMapping() {
        return "A07:2021 - Identification and Authentication Failures";
    }

    @Override
    public List<RuleFinding> evaluate(RuleContext context) {
        List<RuleFinding> findings = new ArrayList<>();
        ParsedJavaFile parsed = context.getParsedJavaFile();
        if (parsed == null || parsed.getRawContent() == null) {
            return findings;
        }

        String raw = parsed.getRawContent();
        if (!JWT_BUILDER.matcher(raw).find() || raw.contains("setExpiration") || raw.contains(".expiration(")) {
            return findings;
        }

        List<String> lines = parsed.getLines();
        for (int i = 0; i < lines.size(); i++) {
            String trimmed = lines.get(i).trim();
            if (trimmed.startsWith("//") || trimmed.startsWith("*")) continue;
            if (JWT_BUILDER.matcher(trimmed).find()) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("Jwts.builder() issues JWT tokens without configuring an expiration timestamp (exp claim).")
                        .impact("Leaked or stolen bearer tokens remain valid indefinitely without forced re-authentication.")
                        .remediation("Set a short-lived expiration via .expiration(Date.from(Instant.now().plusMinutes(15))) and use refresh token rotation.")
                        .suggestedFix(".expiration(Date.from(Instant.now().plus(15, ChronoUnit.MINUTES)))")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(i + 1)
                        .endLine(i + 1)
                        .evidence(trimmed)
                        .references(List.of("https://cwe.mitre.org/data/definitions/613.html"))
                        .build());
            }
        }

        return findings;
    }
}
