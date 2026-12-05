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
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * CR-IAC-013: Detects hardcoded credentials baked into Dockerfile ENV or ARG defaults.
 */
@Component
public class DockerSecretEnvRule implements AnalysisRule {

    private static final Pattern DOCKER_SECRET_ENV = Pattern.compile(
            "(?i)^\\s*(?:ENV|ARG)\\s+[A-Z0-9_]*(?:PASSWORD|SECRET|API_KEY|TOKEN|PRIVATE_KEY)[A-Z0-9_]*\\s*=\\s*[\"']?([^\\s\"'$]{6,})[\"']?"
    );

    @Override
    public String getRuleId() {
        return "CR-IAC-013";
    }

    @Override
    public String getName() {
        return "Hardcoded Secret Baked Into Dockerfile ENV or ARG";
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
        return "A07:2021 - Identification and Authentication Failures";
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
                        if (trimmed.startsWith("#")) continue;
                        Matcher m = DOCKER_SECRET_ENV.matcher(trimmed);
                        if (m.find()) {
                            String val = m.group(1).toLowerCase();
                            if (val.contains("changeme") || val.contains("example") || val.contains("placeholder") || val.startsWith("<")) {
                                continue;
                            }
                            findings.add(RuleFinding.builder()
                                    .ruleId(getRuleId())
                                    .category(getCategory())
                                    .severity(getSeverity())
                                    .confidence(getDefaultConfidence())
                                    .title(getName())
                                    .description("Dockerfile embeds a credential default in an ENV or ARG instruction, persisting secrets in immutable OCI image layers.")
                                    .impact("Anyone with image pull access can inspect container history (`docker history`) to extract credentials.")
                                    .remediation("Pass runtime secrets via Kubernetes Secrets / BuildKit `--mount=type=secret` rather than ENV/ARG defaults.")
                                    .suggestedFix("RUN --mount=type=secret,id=api_token cat /run/secrets/api_token")
                                    .owaspMapping(getOwaspMapping())
                                    .filePath(relPath)
                                    .startLine(i + 1)
                                    .endLine(i + 1)
                                    .evidence(trimmed)
                                    .references(List.of("https://docs.docker.com/build/building/secrets/"))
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
