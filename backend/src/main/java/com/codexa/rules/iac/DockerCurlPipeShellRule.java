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
 * CR-IAC-012: Detects remote script piping into shell interpreters inside Dockerfiles
 * (e.g. curl ... | sh or wget ... | bash) without SHA-256 verification.
 */
@Component
public class DockerCurlPipeShellRule implements AnalysisRule {

    private static final Pattern CURL_PIPE_SHELL = Pattern.compile(
            "(?i)\\b(curl|wget)\\b[^|\\n]*\\|\\s*(sudo\\s+)?(ba)?sh\\b"
    );

    @Override
    public String getRuleId() {
        return "CR-IAC-012";
    }

    @Override
    public String getName() {
        return "Unverified Remote Script Execution in Dockerfile";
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
        return "A08:2021 - Software and Data Integrity Failures";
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
                    String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                    for (int i = 0; i < lines.size(); i++) {
                        String trimmed = lines.get(i).trim();
                        if (trimmed.startsWith("#")) {
                            continue;
                        }
                        if (CURL_PIPE_SHELL.matcher(trimmed).find()) {
                            findings.add(RuleFinding.builder()
                                    .ruleId(getRuleId())
                                    .category(getCategory())
                                    .severity(getSeverity())
                                    .confidence(getDefaultConfidence())
                                    .title(getName())
                                    .description("Dockerfile pipes a remote curl/wget payload directly into sh/bash without checksum verification.")
                                    .impact("Upstream compromise, MITM tampering, or truncated downloads execute arbitrary code during container builds.")
                                    .remediation("Download the installer artifact, verify its SHA-256 digest with sha256sum -c, and only then execute it.")
                                    .suggestedFix("RUN curl -fsSLO https://example.com/install.sh && echo \"<sha256>  install.sh\" | sha256sum -c - && sh install.sh")
                                    .owaspMapping(getOwaspMapping())
                                    .filePath(relPath)
                                    .startLine(i + 1)
                                    .endLine(i + 1)
                                    .evidence(trimmed)
                                    .references(List.of("https://cwe.mitre.org/data/definitions/494.html"))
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
