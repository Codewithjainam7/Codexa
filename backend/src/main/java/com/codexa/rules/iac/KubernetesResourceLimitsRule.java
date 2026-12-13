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
 * CR-K8S-005: Flags Kubernetes Deployment/Pod specs missing container CPU/memory limits.
 */
@Component
public class KubernetesResourceLimitsRule implements AnalysisRule {

    @Override
    public String getRuleId() {
        return "CR-K8S-005";
    }

    @Override
    public String getName() {
        return "Kubernetes Container Missing CPU/Memory Resource Limits";
    }

    @Override
    public Category getCategory() {
        return Category.OPERATIONS;
    }

    @Override
    public Severity getSeverity() {
        return Severity.MEDIUM;
    }

    @Override
    public Confidence getDefaultConfidence() {
        return Confidence.MEDIUM;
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
                if (!(name.endsWith(".yml") || name.endsWith(".yaml"))) {
                    return;
                }
                try {
                    String content = Files.readString(path);
                    if (!(content.contains("kind: Deployment") || content.contains("kind: Pod") || content.contains("kind: StatefulSet"))) {
                        return;
                    }
                    if (content.contains("containers:") && !content.contains("limits:")) {
                        String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                        findings.add(RuleFinding.builder()
                                .ruleId(getRuleId())
                                .category(getCategory())
                                .severity(getSeverity())
                                .confidence(getDefaultConfidence())
                                .title(getName())
                                .description("Kubernetes workload declares containers without resource limits, risking noisy-neighbor node OOM exhaustion.")
                                .impact("A single runaway pod or memory leak can starve co-located workloads and destabilize the Kubernetes node.")
                                .remediation("Define resources.limits.cpu and resources.limits.memory on every container spec.")
                                .suggestedFix("resources:\n  limits:\n    cpu: \"500m\"\n    memory: \"512Mi\"")
                                .owaspMapping(getOwaspMapping())
                                .filePath(relPath)
                                .startLine(1)
                                .endLine(1)
                                .evidence("containers: defined without resources.limits")
                                .references(List.of("https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/"))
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
