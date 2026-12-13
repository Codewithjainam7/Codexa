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
import java.util.stream.Stream;

/**
 * CR-DOCKER-001: Flags Dockerfiles defining ENTRYPOINT or CMD without a HEALTHCHECK probe.
 */
@Component
public class DockerHealthcheckRule implements AnalysisRule {

    @Override
    public String getRuleId() {
        return "CR-DOCKER-001";
    }

    @Override
    public String getName() {
        return "Dockerfile Missing HEALTHCHECK Instruction";
    }

    @Override
    public Category getCategory() {
        return Category.OPERATIONS;
    }

    @Override
    public Severity getSeverity() {
        return Severity.LOW;
    }

    @Override
    public Confidence getDefaultConfidence() {
        return Confidence.MEDIUM;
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
                String name = path.getFileName().toString().toLowerCase();
                if (!(name.equals("dockerfile") || name.startsWith("dockerfile.") || name.endsWith(".dockerfile"))) {
                    return;
                }
                try {
                    List<String> lines = Files.readAllLines(path);
                    boolean hasHealthcheck = false;
                    int entrypointLine = -1;
                    String entrypointEvidence = "";
                    for (int i = 0; i < lines.size(); i++) {
                        String trimmed = lines.get(i).trim();
                        if (trimmed.startsWith("#")) continue;
                        if (trimmed.toUpperCase().startsWith("HEALTHCHECK ")) {
                            hasHealthcheck = true;
                        }
                        if (entrypointLine < 0 && (trimmed.toUpperCase().startsWith("ENTRYPOINT ") || trimmed.toUpperCase().startsWith("CMD "))) {
                            entrypointLine = i + 1;
                            entrypointEvidence = trimmed;
                        }
                    }
                    if (!hasHealthcheck && entrypointLine > 0) {
                        String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                        findings.add(RuleFinding.builder()
                                .ruleId(getRuleId())
                                .category(getCategory())
                                .severity(getSeverity())
                                .confidence(getDefaultConfidence())
                                .title(getName())
                                .description("Container definition specifies ENTRYPOINT/CMD without a HEALTHCHECK probe for orchestrator liveness monitoring.")
                                .impact("Hung or deadlocked worker processes remain marked healthy and continue receiving routed traffic.")
                                .remediation("Add a lightweight HEALTHCHECK instruction probing the application readiness endpoint.")
                                .suggestedFix("HEALTHCHECK --interval=30s --timeout=3s CMD curl -f http://localhost:8080/health || exit 1")
                                .owaspMapping(getOwaspMapping())
                                .filePath(relPath)
                                .startLine(entrypointLine)
                                .endLine(entrypointLine)
                                .evidence(entrypointEvidence)
                                .references(List.of("https://docs.docker.com/reference/dockerfile/#healthcheck"))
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
