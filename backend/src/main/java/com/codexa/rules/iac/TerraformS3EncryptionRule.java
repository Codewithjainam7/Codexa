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
 * CR-S3-002: Missing Terraform S3 Bucket Server-Side Encryption (SSE-KMS / AES256).
 * Detects aws_s3_bucket resources declared without an accompanying server-side encryption configuration.
 */
@Component
public class TerraformS3EncryptionRule implements AnalysisRule {

    private static final Pattern S3_BUCKET_DECL = Pattern.compile(
            "resource\\s+\"aws_s3_bucket\"\\s+\"([^\"]+)\""
    );

    private static final Pattern S3_SSE_CONFIG = Pattern.compile(
            "(?:aws_s3_bucket_server_side_encryption_configuration|server_side_encryption_configuration)"
    );

    @Override
    public String getRuleId() {
        return "CR-S3-002";
    }

    @Override
    public String getName() {
        return "Terraform S3 Bucket Missing Server-Side Encryption";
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
        Path stagingDir = context.getStagingDirectory();
        if (stagingDir == null || !Files.exists(stagingDir)) {
            return findings;
        }

        try (Stream<Path> stream = Files.walk(stagingDir)) {
            stream.filter(Files::isRegularFile).forEach(path -> {
                String name = path.getFileName().toString().toLowerCase();
                if (name.endsWith(".tf")) {
                    try {
                        String content = Files.readString(path);
                        if (S3_BUCKET_DECL.matcher(content).find() && !S3_SSE_CONFIG.matcher(content).find()) {
                            String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                            findings.add(RuleFinding.builder()
                                    .ruleId(getRuleId())
                                    .category(getCategory())
                                    .severity(getSeverity())
                                    .confidence(getDefaultConfidence())
                                    .title("S3 Bucket Missing Explicit Server-Side Encryption Configuration")
                                    .description("Terraform file defines an aws_s3_bucket without an explicit server_side_encryption_configuration resource or block enforcing KMS/AES256.")
                                    .impact("Stored cloud objects may lack compliance-mandated KMS customer-managed key controls and audit logging.")
                                    .remediation("Attach an aws_s3_bucket_server_side_encryption_configuration resource referencing aws:kms.")
                                    .suggestedFix("resource \"aws_s3_bucket_server_side_encryption_configuration\" \"sse\" { bucket = aws_s3_bucket.this.id ... }")
                                    .owaspMapping(getOwaspMapping())
                                    .filePath(relPath)
                                    .startLine(1)
                                    .endLine(1)
                                    .evidence("resource \"aws_s3_bucket\" without SSE block")
                                    .references(List.of("https://cwe.mitre.org/data/definitions/311.html"))
                                    .build());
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
