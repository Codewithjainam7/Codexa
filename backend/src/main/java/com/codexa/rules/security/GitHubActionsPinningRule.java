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
 * CR-GHA-002: Unpinned Third-Party GitHub Actions Workflow Reference.
 * Flags `uses:` steps referencing mutable tags (@v1, @main, @master) instead of immutable 40-char commit SHAs.
 */
@Component
public class GitHubActionsPinningRule implements AnalysisRule {

    private static final Pattern MUTABLE_ACTION_REF = Pattern.compile(
            "(?i)^\\s*-?\\s*uses\\s*:\\s*(?!actions/|github/|\\.\\/)[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+@(?:v\\d+(?:\\.\\d+)*|main|master|latest)\\b"
    );

    @Override
    public String getRuleId() {
        return "CR-GHA-002";
    }

    @Override
    public String getName() {
        return "Unpinned Third-Party GitHub Action (Mutable Tag)";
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
        return "A08:2021 - Software and Data Integrity Failures";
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
                String normalized = path.toString().replace('\\', '/').toLowerCase();
                if (normalized.contains(".github/workflows/") && (normalized.endsWith(".yml") || normalized.endsWith(".yaml"))) {
                    try {
                        List<String> lines = Files.readAllLines(path);
                        String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                        for (int i = 0; i < lines.size(); i++) {
                            String line = lines.get(i);
                            if (MUTABLE_ACTION_REF.matcher(line).find()) {
                                findings.add(RuleFinding.builder()
                                        .ruleId(getRuleId())
                                        .category(getCategory())
                                        .severity(getSeverity())
                                        .confidence(getDefaultConfidence())
                                        .title("Third-Party GitHub Action Pinned to Mutable Tag")
                                        .description("Workflow step references a third-party GitHub Action using a mutable tag or branch name instead of a full 40-character commit SHA. Compromised upstream repositories can force-push malicious code under existing tags.")
                                        .impact("Supply chain compromise of CI runners and exfiltration of repository secrets.")
                                        .remediation("Pin all third-party GitHub Actions to an immutable 40-character commit SHA with an inline version comment.")
                                        .suggestedFix("uses: org/action@<40-char-sha> # v1.2.3")
                                        .owaspMapping(getOwaspMapping())
                                        .filePath(relPath)
                                        .startLine(i + 1)
                                        .endLine(i + 1)
                                        .evidence(line.trim())
                                        .references(List.of("https://cwe.mitre.org/data/definitions/829.html"))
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
