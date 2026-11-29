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
 * CR-K8S-002: Kubernetes Secrets Exposed via Environment Variables.
 */
@Component
public class KubernetesSecretsEnvRule implements AnalysisRule {

    @Override
    public String getRuleId() {
        return "CR-K8S-002";
    }

    @Override
    public String getName() {
        return "Kubernetes Secret Ingestion via Environment Variables";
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
        Path stagingDir = context != null ? context.getStagingDirectory() : null;
        if (stagingDir == null || !Files.exists(stagingDir)) {
            return findings;
        }

        try (Stream<Path> paths = Files.walk(stagingDir)) {
            paths.filter(Files::isRegularFile)
                 .filter(this::isKubernetesManifest)
                 .forEach(path -> scanFile(path, stagingDir, findings));
        } catch (IOException ignored) {
        }

        return findings;
    }

    private boolean isKubernetesManifest(Path path) {
        String filename = path.getFileName().toString().toLowerCase();
        return filename.endsWith(".yaml") || filename.endsWith(".yml");
    }

    private void scanFile(Path path, Path stagingDir, List<RuleFinding> findings) {
        try {
            String content = Files.readString(path);
            if (!content.contains("apiVersion") && !content.contains("kind:")) {
                return;
            }
            String relPath = stagingDir.relativize(path).toString().replace('\\', '/');

            String[] lines = content.split("\\r?\\n");
            for (int i = 0; i < lines.length; i++) {
                String line = lines[i].trim();
                if (line.startsWith("#")) {
                    continue;
                }
                if ((line.contains("secretKeyRef:") || line.contains("secretRef:")) && !line.contains("{{- if")) {
                    findings.add(RuleFinding.builder()
                            .ruleId(getRuleId())
                            .category(getCategory())
                            .severity(getSeverity())
                            .confidence(getDefaultConfidence())
                            .title("Kubernetes Secret Referenced in Environment Variables")
                            .description("Injecting Kubernetes secrets into container environment variables exposes credentials to child processes, crash dumps, and /proc/$PID/environ.")
                            .impact("Potential credential disclosure across subprocesses and runtime diagnostics.")
                            .remediation("Mount secrets as read-only volume files (defaultMode: 0400) or use the Secrets Store CSI Driver.")
                            .owaspMapping(getOwaspMapping())
                            .filePath(relPath)
                            .startLine(i + 1)
                            .endLine(i + 1)
                            .evidence(line)
                            .references(List.of("https://cwe.mitre.org/data/definitions/526.html"))
                            .build());
                }
            }
        } catch (IOException ignored) {
        }
    }
}
