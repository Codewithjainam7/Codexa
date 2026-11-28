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
 * CR-SSRF-002: Cloud Metadata IMDSv1 & Link-Local Endpoint Exposure.
 * Detects hardcoded or reachable references to 169.254.169.254 and insecure IMDSv1 hop configs.
 */
@Component
public class ImdsSsrfRule implements AnalysisRule {

    private static final Pattern IMDS_LITERAL_PATTERN = Pattern.compile(
            "(?:169\\.254\\.169\\.254|metadata\\.google\\.internal|100\\.100\\.100\\.200)"
    );

    private static final Pattern IMDSV1_TERRAFORM_PATTERN = Pattern.compile(
            "(?i)http_tokens\\s*=\\s*[\"']optional[\"']"
    );

    @Override
    public String getRuleId() {
        return "CR-SSRF-002";
    }

    @Override
    public String getName() {
        return "Cloud Metadata IMDSv1 Exposure & Link-Local SSRF Target";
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
        return "A10:2021 - Server-Side Request Forgery (SSRF)";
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
                if (name.endsWith(".java") || name.endsWith(".js") || name.endsWith(".ts")
                        || name.endsWith(".py") || name.endsWith(".go") || name.endsWith(".tf")) {
                    try {
                        List<String> lines = Files.readAllLines(path);
                        String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                        for (int i = 0; i < lines.size(); i++) {
                            String line = lines.get(i);
                            if (IMDS_LITERAL_PATTERN.matcher(line).find() || IMDSV1_TERRAFORM_PATTERN.matcher(line).find()) {
                                findings.add(RuleFinding.builder()
                                        .ruleId(getRuleId())
                                        .category(getCategory())
                                        .severity(getSeverity())
                                        .confidence(getDefaultConfidence())
                                        .title("Cloud Instance Metadata Service (IMDSv1) Exposure")
                                        .description("Detected direct reference to link-local cloud metadata IP or optional IMDSv2 token enforcement (`http_tokens = \"optional\"`). Enables IAM credential theft via SSRF.")
                                        .impact("Compromise of instance IAM roles, temporary STS tokens, and full cloud lateral movement.")
                                        .remediation("Enforce IMDSv2 (`http_tokens = \"required\"`) and block RFC 3927 link-local address ranges (169.254.0.0/16) in outbound HTTP clients.")
                                        .suggestedFix("metadata_options { http_tokens = \"required\" http_endpoint = \"enabled\" }")
                                        .owaspMapping(getOwaspMapping())
                                        .filePath(relPath)
                                        .startLine(i + 1)
                                        .endLine(i + 1)
                                        .evidence(line.trim())
                                        .references(List.of("https://cwe.mitre.org/data/definitions/918.html"))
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
