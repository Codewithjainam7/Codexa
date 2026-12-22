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
 * CR-GRAPHQL-002: Detects GraphQL servers enabling batched array operations without cost/batch limiters.
 */
@Component
public class GraphQlBatchingRule implements AnalysisRule {

    private static final Pattern BATCHING_ENABLED = Pattern.compile(
            "(?i)(?:allowBatchedHttpRequests\\s*:\\s*true|batching\\s*:\\s*true)"
    );

    @Override
    public String getRuleId() {
        return "CR-GRAPHQL-002";
    }

    @Override
    public String getName() {
        return "GraphQL Unbounded Batching Attack Exposure";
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
        return "A04:2021 - Insecure Design";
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
                String name = path.getFileName().toString().toLowerCase();
                if (!(name.endsWith(".js") || name.endsWith(".ts") || name.endsWith(".java") || name.endsWith(".py"))) {
                    return;
                }
                try {
                    List<String> lines = Files.readAllLines(path);
                    String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                    String joined = String.join("\n", lines);
                    if (joined.contains("maxBatchSize") || joined.contains("batchLimit")) {
                        return;
                    }
                    for (int i = 0; i < lines.size(); i++) {
                        String trimmed = lines.get(i).trim();
                        if (trimmed.startsWith("//") || trimmed.startsWith("#")) continue;
                        if (BATCHING_ENABLED.matcher(trimmed).find()) {
                            findings.add(RuleFinding.builder()
                                    .ruleId(getRuleId())
                                    .category(getCategory())
                                    .severity(getSeverity())
                                    .confidence(getDefaultConfidence())
                                    .title(getName())
                                    .description("GraphQL server enables HTTP request batching without specifying a maxBatchSize or cost limiter.")
                                    .impact("Attackers can bundle hundreds of mutations/queries into one HTTP request to bypass per-request rate limits.")
                                    .remediation("Disable allowBatchedHttpRequests or enforce a strict maxBatchSize and query complexity budget.")
                                    .suggestedFix("allowBatchedHttpRequests: false")
                                    .owaspMapping(getOwaspMapping())
                                    .filePath(relPath)
                                    .startLine(i + 1)
                                    .endLine(i + 1)
                                    .evidence(trimmed)
                                    .references(List.of("https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html"))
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
