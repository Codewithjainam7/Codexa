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
 * CR-GHA-003: Detects overly broad GitHub Actions GITHUB_TOKEN permissions (write-all).
 */
@Component
public class GitHubPermissionsRule implements AnalysisRule {

    private static final Pattern WRITE_ALL_PATTERN = Pattern.compile(
            "(?i)^\\s*permissions\\s*:\\s*write-all\\b"
    );

    @Override
    public String getRuleId() {
        return "CR-GHA-003";
    }

    @Override
    public String getName() {
        return "GitHub Actions Broad write-all Token Permissions";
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
                String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                String lower = relPath.toLowerCase();
                if (!(lower.contains(".github/workflows/") && (lower.endsWith(".yml") || lower.endsWith(".yaml")))) {
                    return;
                }
                try {
                    List<String> lines = Files.readAllLines(path);
                    for (int i = 0; i < lines.size(); i++) {
                        String trimmed = lines.get(i).trim();
                        if (trimmed.startsWith("#")) continue;
                        if (WRITE_ALL_PATTERN.matcher(trimmed).find()) {
                            findings.add(RuleFinding.builder()
                                    .ruleId(getRuleId())
                                    .category(getCategory())
                                    .severity(getSeverity())
                                    .confidence(getDefaultConfidence())
                                    .title(getName())
                                    .description("Workflow grants GITHUB_TOKEN write-all scope across repository contents, packages, actions, and deployments.")
                                    .impact("Compromised third-party steps or PR triggers can push malicious tags, rewrite releases, or tamper with deployments.")
                                    .remediation("Enforce least-privilege permissions (e.g., permissions: { contents: read }) per job.")
                                    .suggestedFix("permissions:\n  contents: read")
                                    .owaspMapping(getOwaspMapping())
                                    .filePath(relPath)
                                    .startLine(i + 1)
                                    .endLine(i + 1)
                                    .evidence(trimmed)
                                    .references(List.of("https://docs.github.com/en/actions/security-for-github-actions/security-guides/automatic-token-authentication"))
                                    .build());
                        }
                    }
                } catch (IOException ignored) {
                }
            });
        } catch (IOException ignored) {
        }

        return findings;
    }
}
