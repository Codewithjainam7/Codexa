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
 * CR-REDIRECT-001: Detects unvalidated Spring/Servlet redirects using dynamic user input.
 */
@Component
public class SpringOpenRedirectRule implements AnalysisRule {

    private static final Pattern OPEN_REDIRECT_PATTERN = Pattern.compile(
            "(?:return\\s+\"redirect:\"\\s*\\+\\s*[a-zA-Z_]|sendRedirect\\s*\\(\\s*(?![\"'])[^)]+\\))"
    );

    @Override
    public String getRuleId() {
        return "CR-REDIRECT-001";
    }

    @Override
    public String getName() {
        return "Unvalidated Open Redirect in Controller or Servlet";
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
        if (raw.contains("ALLOWED_REDIRECT_HOSTS") || raw.contains("isAllowedRedirect")) {
            return findings;
        }

        List<String> lines = parsed.getLines();
        for (int i = 0; i < lines.size(); i++) {
            String trimmed = lines.get(i).trim();
            if (trimmed.startsWith("//") || trimmed.startsWith("*")) continue;
            if (OPEN_REDIRECT_PATTERN.matcher(trimmed).find()) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("HTTP redirect target is constructed from dynamic expressions without allowlist host validation.")
                        .impact("Attackers can craft phishing links that bounce off a trusted application origin to malicious domains.")
                        .remediation("Validate redirect targets against a strict relative-path or allowlisted host list before redirecting.")
                        .suggestedFix("if (!url.startsWith(\"/\") || url.startsWith(\"//\")) throw new IllegalArgumentException(\"Invalid redirect\");")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(i + 1)
                        .endLine(i + 1)
                        .evidence(trimmed)
                        .references(List.of("https://cwe.mitre.org/data/definitions/601.html"))
                        .build());
            }
        }

        return findings;
    }
}
