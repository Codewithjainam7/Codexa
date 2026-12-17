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
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * CR-K8S-006: Detects Kubernetes workloads enabling automountServiceAccountToken: true.
 */
@Component
public class KubernetesAutomountTokenRule implements AnalysisRule {

    private static final Pattern AUTOMOUNT_TRUE = Pattern.compile(
            "(?i)^\\s*automountServiceAccountToken\\s*:\\s*true\\b"
    );

    @Override
    public String getRuleId() {
        return "CR-K8S-006";
    }

    @Override
    public String getName() {
        return "Kubernetes ServiceAccount Token Automount Enabled";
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
                String name = path.getFileName().toString().toLowerCase();
                if (!(name.endsWith(".yml") || name.endsWith(".yaml"))) {
                    return;
                }
                try {
                    List<String> lines = Files.readAllLines(path);
                    String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                    for (int i = 0; i < lines.size(); i++) {
                        String trimmed = lines.get(i).trim();
                        if (trimmed.startsWith("#")) continue;
                        if (AUTOMOUNT_TRUE.matcher(trimmed).find()) {
                            findings.add(RuleFinding.builder()
                                    .ruleId(getRuleId())
                                    .category(getCategory())
                                    .severity(getSeverity())
                                    .confidence(getDefaultConfidence())
                                    .title(getName())
                                    .description("Kubernetes Pod/ServiceAccount enables automountServiceAccountToken: true, mounting API credentials into container filesystems.")
                                    .impact("Compromised containers can read /var/run/secrets/kubernetes.io/serviceaccount/token and query the Kubernetes API.")
                                    .remediation("Set automountServiceAccountToken: false unless the workload explicitly interacts with the Kubernetes API.")
                                    .suggestedFix("automountServiceAccountToken: false")
                                    .owaspMapping(getOwaspMapping())
                                    .filePath(relPath)
                                    .startLine(i + 1)
                                    .endLine(i + 1)
                                    .evidence(trimmed)
                                    .references(List.of("https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/"))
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
