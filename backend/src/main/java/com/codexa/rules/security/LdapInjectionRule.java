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
 * CR-LDAP-001: Detects JNDI DirContext.search() calls built with unescaped dynamic filter concatenation.
 */
@Component
public class LdapInjectionRule implements AnalysisRule {

    private static final Pattern LDAP_SEARCH_DYNAMIC = Pattern.compile(
            "\\.search\\s*\\([^)]*(?:\\+|String\\.format)"
    );

    @Override
    public String getRuleId() {
        return "CR-LDAP-001";
    }

    @Override
    public String getName() {
        return "LDAP Filter Injection via Unescaped JNDI Search";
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
        return "A03:2021 - Injection";
    }

    @Override
    public List<RuleFinding> evaluate(RuleContext context) {
        List<RuleFinding> findings = new ArrayList<>();
        ParsedJavaFile parsed = context.getParsedJavaFile();
        if (parsed == null || parsed.getRawContent() == null) {
            return findings;
        }
        String raw = parsed.getRawContent();
        if (!raw.contains("DirContext") && !raw.contains("LdapContext") && !raw.contains("ldap")) {
            return findings;
        }

        List<String> lines = parsed.getLines();
        for (int i = 0; i < lines.size(); i++) {
            String trimmed = lines.get(i).trim();
            if (trimmed.startsWith("//") || trimmed.startsWith("*")) continue;
            if (LDAP_SEARCH_DYNAMIC.matcher(trimmed).find()) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("JNDI DirContext.search() constructs an LDAP filter using dynamic concatenation without escaping.")
                        .impact("Attackers can bypass directory authentication or exfiltrate sensitive directory attributes.")
                        .remediation("Use parameterized search filter placeholders ({0}) or escape inputs with LdapEncoder.filterEncode().")
                        .suggestedFix("ctx.search(baseDn, \"(uid={0})\", new Object[]{username}, controls);")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(i + 1)
                        .endLine(i + 1)
                        .evidence(trimmed)
                        .references(List.of("https://cwe.mitre.org/data/definitions/90.html"))
                        .build());
            }
        }
        return findings;
    }
}
