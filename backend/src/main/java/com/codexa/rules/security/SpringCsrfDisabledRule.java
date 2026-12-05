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
 * CR-SPRING-001: Detects Spring Security CSRF protection being globally disabled
 * on stateful web applications without stateless JWT/API token enforcement.
 */
@Component
public class SpringCsrfDisabledRule implements AnalysisRule {

    private static final Pattern CSRF_DISABLE = Pattern.compile(
            "(?:\\.csrf\\s*\\([^)]*AbstractHttpConfigurer::disable[^)]*\\)|\\.csrf\\s*\\([^)]*->[^)]*\\.disable\\s*\\(\\)|\\.csrf\\s*\\(\\)\\s*\\.disable\\s*\\(\\))"
    );

    @Override
    public String getRuleId() {
        return "CR-SPRING-001";
    }

    @Override
    public String getName() {
        return "Spring Security CSRF Protection Disabled in Stateful Context";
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
        return Confidence.MEDIUM;
    }

    @Override
    public String getOwaspMapping() {
        return "A01:2021 - Broken Access Control";
    }

    @Override
    public List<RuleFinding> evaluate(RuleContext context) {
        List<RuleFinding> findings = new ArrayList<>();
        ParsedJavaFile parsed = context.getParsedJavaFile();
        if (parsed == null || parsed.getRawContent() == null) {
            return findings;
        }

        String raw = parsed.getRawContent();
        if (raw.contains("SessionCreationPolicy.STATELESS")) {
            return findings;
        }

        List<String> lines = parsed.getLines();
        for (int i = 0; i < lines.size(); i++) {
            String trimmed = lines.get(i).trim();
            if (trimmed.startsWith("//") || trimmed.startsWith("*")) continue;
            if (CSRF_DISABLE.matcher(trimmed).find()) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("Spring Security disables CSRF protection without configuring SessionCreationPolicy.STATELESS.")
                        .impact("Cookie-backed browser sessions remain vulnerable to forged cross-site state-changing HTTP requests.")
                        .remediation("Keep CSRF enabled with CookieCsrfTokenRepository, or enforce SessionCreationPolicy.STATELESS for pure bearer-token APIs.")
                        .suggestedFix(".sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(i + 1)
                        .endLine(i + 1)
                        .evidence(trimmed)
                        .references(List.of("https://cwe.mitre.org/data/definitions/352.html"))
                        .build());
            }
        }

        return findings;
    }
}
