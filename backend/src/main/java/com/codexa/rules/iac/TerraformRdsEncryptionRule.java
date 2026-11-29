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
 * CR-IAC-010: Terraform Unencrypted RDS Storage & Disabled KMS Rotation.
 */
@Component
public class TerraformRdsEncryptionRule implements AnalysisRule {

    private static final Pattern UNENCRYPTED_RDS = Pattern.compile(
            "(?i)storage_encrypted\\s*=\\s*false"
    );

    private static final Pattern PUBLIC_RDS = Pattern.compile(
            "(?i)publicly_accessible\\s*=\\s*true"
    );

    private static final Pattern KMS_NO_ROTATION = Pattern.compile(
            "(?i)enable_key_rotation\\s*=\\s*false"
    );

    private static final Pattern SHORT_KMS_DELETION = Pattern.compile(
            "(?i)deletion_window_in_days\\s*=\\s*[1-6]\\b"
    );

    @Override
    public String getRuleId() {
        return "CR-IAC-010";
    }

    @Override
    public String getName() {
        return "Terraform RDS Unencrypted Storage & KMS Key Rotation Disabled";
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
        return "A02:2021 - Cryptographic Failures";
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
                 .filter(this::isTerraformFile)
                 .forEach(path -> scanFile(path, stagingDir, findings));
        } catch (IOException ignored) {
        }

        return findings;
    }

    private boolean isTerraformFile(Path path) {
        String filename = path.getFileName().toString().toLowerCase();
        return filename.endsWith(".tf") || filename.endsWith(".tfvars");
    }

    private void scanFile(Path path, Path stagingDir, List<RuleFinding> findings) {
        try {
            String content = Files.readString(path);
            String relPath = stagingDir.relativize(path).toString().replace('\\', '/');

            String[] lines = content.split("\\r?\\n");
            for (int i = 0; i < lines.length; i++) {
                String line = lines[i].trim();
                if (line.startsWith("#") || line.startsWith("//")) {
                    continue;
                }
                if (UNENCRYPTED_RDS.matcher(line).find()) {
                    findings.add(buildFinding(Severity.HIGH, "RDS Storage Encryption Disabled",
                            "RDS database instance explicitly disables storage encryption.",
                            "Set storage_encrypted = true with a valid kms_key_id.", relPath, i + 1, line));
                } else if (PUBLIC_RDS.matcher(line).find()) {
                    findings.add(buildFinding(Severity.CRITICAL, "RDS Instance Publicly Accessible",
                            "RDS database instance is configured to be publicly accessible from the internet.",
                            "Set publicly_accessible = false and place database inside private VPC subnets.", relPath, i + 1, line));
                } else if (KMS_NO_ROTATION.matcher(line).find()) {
                    findings.add(buildFinding(Severity.MEDIUM, "AWS KMS Key Automatic Rotation Disabled",
                            "AWS KMS Key has automatic annual key rotation disabled.",
                            "Set enable_key_rotation = true on aws_kms_key.", relPath, i + 1, line));
                } else if (SHORT_KMS_DELETION.matcher(line).find()) {
                    findings.add(buildFinding(Severity.MEDIUM, "AWS KMS Key Deletion Window Below Threshold",
                            "AWS KMS Key deletion window is less than the 7-day safety threshold, risking accidental data loss.",
                            "Set deletion_window_in_days to at least 7 days (recommended 30 days).", relPath, i + 1, line));
                }
            }
        } catch (IOException ignored) {
        }
    }

    private RuleFinding buildFinding(Severity severity, String title, String desc, String rem, String file, int line, String evidence) {
        return RuleFinding.builder()
                .ruleId(getRuleId())
                .category(getCategory())
                .severity(severity)
                .confidence(getDefaultConfidence())
                .title(title)
                .description(desc)
                .impact("Potential exposure or permanent cryptoshredding loss of persistent database data.")
                .remediation(rem)
                .owaspMapping(getOwaspMapping())
                .filePath(file)
                .startLine(line)
                .endLine(line)
                .evidence(evidence)
                .references(List.of("https://cwe.mitre.org/data/definitions/311.html"))
                .build();
    }
}
