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
 * CR-COOKIE-001: Detects HTTP cookies explicitly disabling HttpOnly or Secure flags.
 */
@Component
public class InsecureCookieFlagRule implements AnalysisRule {

    private static final Pattern INSECURE_COOKIE_FLAG = Pattern.compile(
            "(?i)(?:\\.setHttpOnly\\s*\\(\\s*false\\s*\\)|\\.setSecure\\s*\\(\\s*false\\s*\\)|\\.httpOnly\\s*\\(\\s*false\\s*\\)|\\.secure\\s*\\(\\s*false\\s*\\))"
    );

    @Override
    public String getRuleId() {
        return "CR-COOKIE-001";
    }

    @Override
    public String getName() {
        return "Insecure Cookie Configuration (HttpOnly / Secure Disabled)";
    }

    @Override
    public Category getCategory() {
        return Category.SECURITY;
    }

    @Override
    public Severity getSeverity() {
        return Severity.HIGH;
    }

    @Override
    public Confidence getDefaultConfidence() {
        return Confidence.HIGH;
    }

    @Override
    public String getOwaspMapping() {
        return "A05:2021 - Security Misconfiguration";
    }

    @Override
    public List<RuleFinding> evaluate(RuleContext context) {
        List<RuleFinding> findings = new ArrayList<>();
        ParsedJavaFile parsed = context.getParsedJavaFile();
        if (parsed == null || parsed.getRawContent() == null) {
            return findings;
        }

        List<String> lines = parsed.getLines();
        for (int i = 0; i < lines.size(); i++) {
            String trimmed = lines.get(i).trim();
            if (trimmed.startsWith("//") || trimmed.startsWith("*")) continue;
            if (INSECURE_COOKIE_FLAG.matcher(trimmed).find()) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("Cookie configuration explicitly disables HttpOnly or Secure transport flags.")
                        .impact("Session cookies become readable via client-side XSS (document.cookie) or exposed over plaintext HTTP.")
                        .remediation("Set HttpOnly=true, Secure=true, and SameSite=Lax/Strict on all session and auth cookies.")
                        .suggestedFix("cookie.setHttpOnly(true);\ncookie.setSecure(true);")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(i + 1)
                        .endLine(i + 1)
                        .evidence(trimmed)
                        .references(List.of("https://cwe.mitre.org/data/definitions/614.html"))
                        .build());
            }
        }

        return findings;
    }
}
