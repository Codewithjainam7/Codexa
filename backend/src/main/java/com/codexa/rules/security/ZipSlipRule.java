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

/**
 * CR-ZIP-001: Detects Zip Slip archive extraction path traversal when ZipEntry.getName() is used without canonical prefix check.
 */
@Component
public class ZipSlipRule implements AnalysisRule {

    @Override
    public String getRuleId() {
        return "CR-ZIP-001";
    }

    @Override
    public String getName() {
        return "Archive Extraction Path Traversal (Zip Slip)";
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
        if (!raw.contains("ZipEntry") && !raw.contains("getNextEntry")) {
            return findings;
        }
        if (raw.contains("startsWith(") && (raw.contains("normalize()") || raw.contains("getCanonicalPath()") || raw.contains("toRealPath("))) {
            return findings;
        }

        List<String> lines = parsed.getLines();
        for (int i = 0; i < lines.size(); i++) {
            String trimmed = lines.get(i).trim();
            if (trimmed.startsWith("//") || trimmed.startsWith("*")) continue;
            if (trimmed.contains(".getName()")) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("ZipEntry.getName() is resolved without canonical destination prefix verification.")
                        .impact("Malicious archives with '../' entries can overwrite arbitrary files outside the extraction directory.")
                        .remediation("Normalize the resolved target Path and verify it startsWith(destDir.toAbsolutePath().normalize()).")
                        .suggestedFix("if (!outPath.normalize().startsWith(destDir.normalize())) throw new SecurityException(\"Zip Slip\");")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(i + 1)
                        .endLine(i + 1)
                        .evidence(trimmed)
                        .references(List.of("https://cwe.mitre.org/data/definitions/22.html"))
                        .build());
            }
        }
        return findings;
    }
}
