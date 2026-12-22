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
 * CR-TF-003: Detects Terraform security group rules exposing SSH/RDP/Database ports to 0.0.0.0/0.
 */
@Component
public class TerraformPublicPortIngressRule implements AnalysisRule {

    private static final Pattern SENSITIVE_PORT = Pattern.compile(
            "(?i)\\b(?:from_port|to_port)\\s*=\\s*(?:22|3389|5432|3306|27017|6379)\\b"
    );

    @Override
    public String getRuleId() {
        return "CR-TF-003";
    }

    @Override
    public String getName() {
        return "Terraform Public 0.0.0.0/0 Ingress on Sensitive Admin or DB Port";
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
                if (!path.getFileName().toString().toLowerCase().endsWith(".tf")) {
                    return;
                }
                try {
                    List<String> lines = Files.readAllLines(path);
                    String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                    for (int i = 0; i < lines.size(); i++) {
                        String trimmed = lines.get(i).trim();
                        if (trimmed.startsWith("#")) continue;
                        if (SENSITIVE_PORT.matcher(trimmed).find()) {
                            String window = String.join("\n", lines.subList(Math.max(0, i - 2), Math.min(lines.size(), i + 6)));
                            if (window.contains("0.0.0.0/0") || window.contains("::/0")) {
                                findings.add(RuleFinding.builder()
                                        .ruleId(getRuleId())
                                        .category(getCategory())
                                        .severity(getSeverity())
                                        .confidence(getDefaultConfidence())
                                        .title(getName())
                                        .description("Security group rule opens sensitive SSH/RDP/Database port directly to 0.0.0.0/0.")
                                        .impact("Exposes administrative or persistence ports to automated internet brute-force and exploit scanners.")
                                        .remediation("Restrict cidr_blocks to corporate VPN / VPC subnets or use AWS SSM Session Manager.")
                                        .suggestedFix("cidr_blocks = [\"10.0.0.0/8\"]")
                                        .owaspMapping(getOwaspMapping())
                                        .filePath(relPath)
                                        .startLine(i + 1)
                                        .endLine(i + 1)
                                        .evidence(trimmed)
                                        .references(List.of("https://cwe.mitre.org/data/definitions/284.html"))
                                        .build());
                            }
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
