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
 * CR-XPATH-001: Detects XPath.compile() / XPath.evaluate() calls built from concatenated user input.
 */
@Component
public class XpathInjectionRule implements AnalysisRule {

    private static final Pattern XPATH_DYNAMIC = Pattern.compile(
            "xpath\\.(?:compile|evaluate)\\s*\\([^)]*\\+"
    );

    @Override
    public String getRuleId() {
        return "CR-XPATH-001";
    }

    @Override
    public String getName() {
        return "XPath Expression Injection";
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

        List<String> lines = parsed.getLines();
        for (int i = 0; i < lines.size(); i++) {
            String trimmed = lines.get(i).trim();
            if (trimmed.startsWith("//") || trimmed.startsWith("*")) continue;
            if (XPATH_DYNAMIC.matcher(trimmed.toLowerCase()).find()) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("XPath expression is dynamically concatenated without XPathVariableResolver parameterization.")
                        .impact("Attackers can alter XPath predicates to bypass authentication or extract arbitrary XML nodes.")
                        .remediation("Bind dynamic values through XPathVariableResolver instead of concatenating strings into XPath queries.")
                        .suggestedFix("xpath.setXPathVariableResolver(v -> \"user\".equals(v.getLocalPart()) ? input : null);")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(i + 1)
                        .endLine(i + 1)
                        .evidence(trimmed)
                        .references(List.of("https://cwe.mitre.org/data/definitions/643.html"))
                        .build());
            }
        }
        return findings;
    }
}
