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
 * CR-ACTUATOR-001: Detects wildcard Spring Boot Actuator endpoint exposure
 * in application.properties and application.yml configurations.
 */
@Component
public class SpringActuatorExposureRule implements AnalysisRule {

    private static final Pattern ACTUATOR_WILDCARD = Pattern.compile(
            "(?i)(management\\.endpoints\\.web\\.exposure\\.include\\s*[:=]\\s*['\"]?\\*['\"]?|exposure\\s*:\\s*\\{\\s*include\\s*:\\s*['\"]?\\*['\"]?|include\\s*:\\s*['\"]?\\*['\"]?)"
    );

    @Override
    public String getRuleId() {
        return "CR-ACTUATOR-001";
    }

    @Override
    public String getName() {
        return "Spring Boot Actuator Wildcard Exposure";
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
        Path stagingDir = context.getStagingDirectory();
        if (stagingDir == null || !Files.exists(stagingDir)) {
            return findings;
        }

        try (Stream<Path> stream = Files.walk(stagingDir)) {
            stream.filter(Files::isRegularFile).forEach(path -> {
                String name = path.getFileName().toString().toLowerCase();
                if (!(name.endsWith(".properties") || (name.contains("application") && (name.endsWith(".yml") || name.endsWith(".yaml"))))) {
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
                        if (ACTUATOR_WILDCARD.matcher(trimmed).find()) {
                            findings.add(RuleFinding.builder()
                                    .ruleId(getRuleId())
                                    .category(getCategory())
                                    .severity(getSeverity())
                                    .confidence(getDefaultConfidence())
                                    .title(getName())
                                    .description("All Spring Boot Actuator endpoints are exposed via wildcard ('*'), potentially leaking /env, /heapdump, and /beans telemetry.")
                                    .impact("Exposes environment secrets, heap memory dumps, thread traces, and internal bean mappings to unauthenticated callers.")
                                    .remediation("Restrict management.endpoints.web.exposure.include to 'health,info,prometheus' and enforce authenticated management port isolation.")
                                    .suggestedFix("management.endpoints.web.exposure.include=health,info")
                                    .owaspMapping(getOwaspMapping())
                                    .filePath(relPath)
                                    .startLine(i + 1)
                                    .endLine(i + 1)
                                    .evidence(trimmed)
                                    .references(List.of("https://docs.spring.io/spring-boot/reference/actuator/endpoints.html"))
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
