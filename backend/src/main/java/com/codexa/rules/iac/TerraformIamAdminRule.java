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
 * CR-IAM-002: Detects attachment of AWS AdministratorAccess managed policies or
 * wildcard IAM resource bindings across Terraform and CloudFormation manifests.
 */
@Component
public class TerraformIamAdminRule implements AnalysisRule {

    private static final Pattern ADMIN_POLICY_PATTERN = Pattern.compile(
            "(?i)(arn:aws:iam::aws:policy/AdministratorAccess|\"Resource\"\\s*:\\s*\"\\*\"|resources\\s*=\\s*\\[\\s*\"\\*\"\\s*])"
    );

    @Override
    public String getRuleId() {
        return "CR-IAM-002";
    }

    @Override
    public String getName() {
        return "Cloud IAM Administrator Policy Attachment";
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
                if (!(name.endsWith(".tf") || name.endsWith(".json") || name.endsWith(".yml") || name.endsWith(".yaml"))) {
                    return;
                }
                try {
                    List<String> lines = Files.readAllLines(path);
                    String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                    for (int i = 0; i < lines.size(); i++) {
                        String trimmed = lines.get(i).trim();
                        if (trimmed.startsWith("#") || trimmed.startsWith("//")) {
                            continue;
                        }
                        if (ADMIN_POLICY_PATTERN.matcher(trimmed).find()) {
                            findings.add(RuleFinding.builder()
                                    .ruleId(getRuleId())
                                    .category(getCategory())
                                    .severity(getSeverity())
                                    .confidence(getDefaultConfidence())
                                    .title(getName())
                                    .description("IAM policy attaches AdministratorAccess or unrestricted wildcard resource scope ('*'), granting full account control.")
                                    .impact("Compromise of this principal enables complete cloud account takeover and lateral infrastructure destruction.")
                                    .remediation("Replace AdministratorAccess with scoped least-privilege managed or inline IAM policies targeting explicit resource ARNs.")
                                    .suggestedFix("policy_arn = aws_iam_policy.scoped_service_policy.arn")
                                    .owaspMapping(getOwaspMapping())
                                    .filePath(relPath)
                                    .startLine(i + 1)
                                    .endLine(i + 1)
                                    .evidence(trimmed)
                                    .references(List.of("https://cwe.mitre.org/data/definitions/269.html"))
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
