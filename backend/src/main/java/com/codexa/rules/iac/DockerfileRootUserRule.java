package com.codexa.rules.iac;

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
import java.util.Locale;
import java.util.stream.Stream;

/**
 * CR-DOCKER-002: Flags Dockerfiles that do not switch to a non-root USER instruction.
 */
@Component
public class DockerfileRootUserRule implements AnalysisRule {

    @Override
    public String getRuleId() {
        return "CR-DOCKER-002";
    }

    @Override
    public String getName() {
        return "Dockerfile Runs Container as Root Without USER Instruction";
    }

    @Override
    public Category getCategory() {
        return Category.SECURITY;
    }

    @Override
    public Severity getSeverity() {
        return Severity.MEDIUM;
    }

    @Override
    public Confidence getDefaultConfidence() {
        return Confidence.HIGH;
    }

    @Override
    public String getOwaspMapping() {
        return "A05:2021 - Security Misconfiguration";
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
                String name = path.getFileName().toString().toLowerCase(Locale.ROOT);
                if (!(name.equals("dockerfile") || name.startsWith("dockerfile.") || name.endsWith(".dockerfile"))) {
                    return;
                }
                try {
                    List<String> lines = Files.readAllLines(path);
                    boolean hasNonRootUser = false;
                    int firstFromLine = 1;
                    String evidence = "";
                    for (int i = 0; i < lines.size(); i++) {
                        String trimmed = lines.get(i).trim();
                        if (trimmed.startsWith("#") || trimmed.isEmpty()) continue;
                        if (evidence.isEmpty() && trimmed.toUpperCase(Locale.ROOT).startsWith("FROM ")) {
                            firstFromLine = i + 1;
                            evidence = trimmed;
                        }
                        if (trimmed.toUpperCase(Locale.ROOT).startsWith("USER ")) {
                            String userArg = trimmed.substring(5).trim().toLowerCase(Locale.ROOT);
                            if (!userArg.equals("root") && !userArg.equals("0")) {
                                hasNonRootUser = true;
                            }
                        }
                    }
                    if (!hasNonRootUser && !evidence.isEmpty()) {
                        String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                        findings.add(RuleFinding.builder()
                                .ruleId(getRuleId())
                                .category(getCategory())
                                .severity(getSeverity())
                                .confidence(getDefaultConfidence())
                                .title(getName())
                                .description("Dockerfile omits a non-root USER instruction, running the container process as root by default.")
                                .impact("Container breakout or file write vulnerabilities gain root privileges inside the container namespace.")
                                .remediation("Create and switch to an unprivileged user (e.g., USER appuser) before ENTRYPOINT or CMD.")
                                .suggestedFix("RUN adduser -D appuser && USER appuser")
                                .owaspMapping(getOwaspMapping())
                                .filePath(relPath)
                                .startLine(firstFromLine)
                                .endLine(firstFromLine)
                                .evidence(evidence)
                                .references(List.of("https://cwe.mitre.org/data/definitions/250.html"))
                                .build());
                    }
                } catch (IOException ignored) {
                }
            });
        } catch (IOException ignored) {
        }
        return findings;
    }
}
