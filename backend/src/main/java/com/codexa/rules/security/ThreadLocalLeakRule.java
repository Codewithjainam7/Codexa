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
 * CR-THREAD-001: ThreadLocal Context Leak & Security Context Crossover.
 */
@Component
public class ThreadLocalLeakRule implements AnalysisRule {

    private static final Pattern THREAD_LOCAL_DECL = Pattern.compile(
            "(?:ThreadLocal|InheritableThreadLocal)<[\\w<>\\[\\]]+>\\s+([a-zA-Z_][a-zA-Z0-9_]*)"
    );

    private static final Pattern THREAD_LOCAL_REMOVE = Pattern.compile(
            "\\.(?:remove|clearContext)\\s*\\("
    );

    @Override
    public String getRuleId() {
        return "CR-THREAD-001";
    }

    @Override
    public String getName() {
        return "ThreadLocal Context Leakage & Missing Cleanup";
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
        return "A04:2021 - Insecure Design";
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
                 .filter(p -> p.getFileName().toString().endsWith(".java"))
                 .forEach(path -> scanFile(path, stagingDir, findings));
        } catch (IOException ignored) {
        }

        return findings;
    }

    private void scanFile(Path path, Path stagingDir, List<RuleFinding> findings) {
        try {
            String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
            if (relPath.toLowerCase().contains("/test/") || relPath.toLowerCase().contains("rules/")) {
                return;
            }
            String content = Files.readString(path);
            if (!content.contains("ThreadLocal")) {
                return;
            }

            if (THREAD_LOCAL_DECL.matcher(content).find() && !THREAD_LOCAL_REMOVE.matcher(content).find()) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title("ThreadLocal Declared Without Lifecycle Cleanup")
                        .description("Class declares ThreadLocal state without any .remove() or clearContext() cleanup invocations, risking cross-tenant context contamination and memory leaks across worker thread pools.")
                        .impact("Recycled servlet threads may expose previous user/tenant authentication context.")
                        .remediation("Always invoke ThreadLocal.remove() inside a finally block.")
                        .owaspMapping(getOwaspMapping())
                        .filePath(relPath)
                        .startLine(1)
                        .endLine(1)
                        .evidence("ThreadLocal declared without .remove() cleanup")
                        .references(List.of("https://cwe.mitre.org/data/definitions/404.html"))
                        .build());
            }
        } catch (IOException ignored) {
        }
    }
}
