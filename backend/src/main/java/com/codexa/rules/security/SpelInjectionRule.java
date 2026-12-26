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
 * CR-SPEL-001: Detects Spring Expression Language (SpEL) injection via parseExpression() on dynamic input.
 */
@Component
public class SpelInjectionRule implements AnalysisRule {

    private static final Pattern SPEL_CALL = Pattern.compile("parseExpression\\s*\\(\\s*(?!\"[^\"]*\"\\s*\\))[^)]+\\)");

    @Override
    public String getRuleId() {
        return "CR-SPEL-001";
    }

    @Override
    public String getName() {
        return "Spring Expression Language (SpEL) Injection";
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
        return "A03:2021 - Injection";
    }

    @Override
    public List<RuleFinding> evaluate(RuleContext context) {
        List<RuleFinding> findings = new ArrayList<>();
        ParsedJavaFile parsed = context.getParsedJavaFile();
        if (parsed == null || parsed.getRawContent() == null) {
            return findings;
        }
        if (parsed.getRawContent().contains("SimpleEvaluationContext")) {
            return findings;
        }

        List<String> lines = parsed.getLines();
        for (int i = 0; i < lines.size(); i++) {
            String trimmed = lines.get(i).trim();
            if (trimmed.startsWith("//") || trimmed.startsWith("*")) continue;
            if (SPEL_CALL.matcher(trimmed).find()) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("SpelExpressionParser.parseExpression() evaluates a dynamic expression without SimpleEvaluationContext.")
                        .impact("Attackers can execute arbitrary Java methods via T(java.lang.Runtime).getRuntime().exec(...).")
                        .remediation("Use SimpleEvaluationContext for restricted data binding or avoid parsing untrusted SpEL strings.")
                        .suggestedFix("EvaluationContext ctx = SimpleEvaluationContext.forReadOnlyDataBinding().build();")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(i + 1)
                        .endLine(i + 1)
                        .evidence(trimmed)
                        .references(List.of("https://cwe.mitre.org/data/definitions/917.html"))
                        .build());
            }
        }
        return findings;
    }
}
