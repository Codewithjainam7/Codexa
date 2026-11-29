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
 * CR-IAC-009: Dangerous Dockerfile Privilege Escalation & Sudo Installation.
 */
@Component
public class DockerfilePrivilegeRule implements AnalysisRule {

    private static final Pattern SUID_SET_PATTERN = Pattern.compile(
            "(?i)chmod\\s+(?:[ug]\\+s|[1-7]?[4-7][0-7]{2})"
    );

    private static final Pattern SUDO_INSTALL_PATTERN = Pattern.compile(
            "(?i)(?:apt-get|yum|dnf|apk|pacman)\\s+(?:install|add)\\s+.*\\bsudo\\b"
    );

    private static final Pattern SUDOERS_NOPASSWD = Pattern.compile(
            "(?i)NOPASSWD\\s*:\\s*ALL"
    );

    @Override
    public String getRuleId() {
        return "CR-IAC-009";
    }

    @Override
    public String getName() {
        return "Dockerfile SUID Escalation & Sudo Package Installation";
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
                 .filter(this::isDockerfile)
                 .forEach(path -> scanFile(path, stagingDir, findings));
        } catch (IOException ignored) {
        }

        return findings;
    }

    private boolean isDockerfile(Path path) {
        String filename = path.getFileName().toString().toLowerCase();
        return filename.equals("dockerfile") || filename.startsWith("dockerfile.") || filename.endsWith(".dockerfile");
    }

    private void scanFile(Path path, Path stagingDir, List<RuleFinding> findings) {
        try {
            String content = Files.readString(path);
            String relPath = stagingDir.relativize(path).toString().replace('\\', '/');

            String[] lines = content.split("\\r?\\n");
            for (int i = 0; i < lines.length; i++) {
                String line = lines[i].trim();
                if (line.startsWith("#")) {
                    continue;
                }
                if (SUID_SET_PATTERN.matcher(line).find()) {
                    findings.add(RuleFinding.builder()
                            .ruleId(getRuleId())
                            .category(getCategory())
                            .severity(getSeverity())
                            .confidence(getDefaultConfidence())
                            .title("Dockerfile SUID/SGID Bit Privilege Escalation")
                            .description("Granting SUID/SGID permission bits inside a container image facilitates local privilege escalation.")
                            .impact("Compromised low-privilege container processes can escalate to root via SUID binaries.")
                            .remediation("Strip SUID/SGID bits from system binaries and execute services as unprivileged users.")
                            .owaspMapping(getOwaspMapping())
                            .filePath(relPath)
                            .startLine(i + 1)
                            .endLine(i + 1)
                            .evidence(line)
                            .references(List.of("https://cwe.mitre.org/data/definitions/250.html"))
                            .build());
                } else if (SUDO_INSTALL_PATTERN.matcher(line).find() || SUDOERS_NOPASSWD.matcher(line).find()) {
                    findings.add(RuleFinding.builder()
                            .ruleId(getRuleId())
                            .category(getCategory())
                            .severity(Severity.HIGH)
                            .confidence(Confidence.HIGH)
                            .title("Dockerfile Sudo Utility / NOPASSWD Installation")
                            .description("Installing sudo or setting NOPASSWD in container images violates the principle of least privilege.")
                            .impact("Provides direct privilege escalation vectors inside running containers.")
                            .remediation("Remove sudo from container dependencies and drop privileges with the USER instruction.")
                            .owaspMapping(getOwaspMapping())
                            .filePath(relPath)
                            .startLine(i + 1)
                            .endLine(i + 1)
                            .evidence(line)
                            .references(List.of("https://cwe.mitre.org/data/definitions/250.html"))
                            .build());
                }
            }
        } catch (IOException ignored) {
        }
    }
}
