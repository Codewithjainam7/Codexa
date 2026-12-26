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
 * CR-DESER-003: Detects unsafe SnakeYAML deserialization via new Yaml().load(...) without SafeConstructor.
 */
@Component
public class YamlUnsafeLoadRule implements AnalysisRule {

    private static final Pattern UNSAFE_YAML_LOAD = Pattern.compile("new\\s+Yaml\\s*\\(\\s*\\)\\s*\\.load\\s*\\(");

    @Override
    public String getRuleId() {
        return "CR-DESER-003";
    }

    @Override
    public String getName() {
        return "Unsafe YAML Deserialization Without SafeConstructor";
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
        return "A08:2021 - Software and Data Integrity Failures";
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
            if (UNSAFE_YAML_LOAD.matcher(trimmed).find()) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("SnakeYAML new Yaml().load() uses unrestricted object constructor enabling remote code execution.")
                        .impact("Untrusted YAML payloads can instantiate arbitrary Java gadgets and execute OS commands.")
                        .remediation("Pass new SafeConstructor(new LoaderOptions()) to the Yaml constructor.")
                        .suggestedFix("Yaml yaml = new Yaml(new SafeConstructor(new LoaderOptions()));")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(i + 1)
                        .endLine(i + 1)
                        .evidence(trimmed)
                        .references(List.of("https://cwe.mitre.org/data/definitions/502.html"))
                        .build());
            }
        }
        return findings;
    }
}
