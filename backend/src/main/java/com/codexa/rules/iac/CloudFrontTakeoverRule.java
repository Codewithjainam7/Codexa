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
 * CR-IAC-011: Insecure CloudFront Viewer Protocol & S3 Website Exposure.
 */
@Component
public class CloudFrontTakeoverRule implements AnalysisRule {

    private static final Pattern VIEWER_ALLOW_ALL = Pattern.compile(
            "(?i)viewer_protocol_policy\\s*=\\s*[\"']allow-all[\"']"
    );

    @Override
    public String getRuleId() {
        return "CR-IAC-011";
    }

    @Override
    public String getName() {
        return "CloudFront Insecure HTTP Viewer Protocol";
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
                 .filter(this::isIacFile)
                 .forEach(path -> scanFile(path, stagingDir, findings));
        } catch (IOException ignored) {
        }

        return findings;
    }

    private boolean isIacFile(Path path) {
        String filename = path.getFileName().toString().toLowerCase();
        return filename.endsWith(".tf") || filename.endsWith(".json") || filename.endsWith(".yaml");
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
                if (VIEWER_ALLOW_ALL.matcher(line).find()) {
                    findings.add(RuleFinding.builder()
                            .ruleId(getRuleId())
                            .category(getCategory())
                            .severity(getSeverity())
                            .confidence(getDefaultConfidence())
                            .title("CloudFront Viewer Protocol Allows Unencrypted HTTP")
                            .description("CloudFront viewer_protocol_policy is set to 'allow-all', permitting plain unencrypted HTTP transport.")
                            .impact("Permits eavesdropping, session hijacking, and content tampering in transit.")
                            .remediation("Set viewer_protocol_policy = \"redirect-to-https\" or \"https-only\".")
                            .owaspMapping(getOwaspMapping())
                            .filePath(relPath)
                            .startLine(i + 1)
                            .endLine(i + 1)
                            .evidence(line)
                            .references(List.of("https://cwe.mitre.org/data/definitions/319.html"))
                            .build());
                }
            }
        } catch (IOException ignored) {
        }
    }
}
