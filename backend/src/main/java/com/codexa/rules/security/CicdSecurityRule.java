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
 * CR-CICD-001: CI/CD Pipeline Script Injection & Untrusted PR Head Checkout.
 */
@Component
public class CicdSecurityRule implements AnalysisRule {

    private static final Pattern UNTRUSTED_EXPRESSION_PATTERN = Pattern.compile(
            "\\$\\{\\{\\s*github\\.event\\.(?:issue\\.title|issue\\.body|pull_request\\.title|pull_request\\.body|pull_request\\.head\\.ref|comment\\.body)\\s*\\}\\}"
    );

    private static final Pattern INSECURE_PR_TARGET_CHECKOUT = Pattern.compile(
            "(?i)ref\\s*:\\s*\\$\\{\\{\\s*github\\.event\\.pull_request\\.head\\.(?:sha|ref)\\s*\\}\\}"
    );

    @Override
    public String getRuleId() {
        return "CR-CICD-001";
    }

    @Override
    public String getName() {
        return "CI/CD Workflow Script Injection & Untrusted Checkout";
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
        return "A03:2021 - Injection";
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
                 .filter(this::isWorkflowFile)
                 .forEach(path -> scanFile(path, stagingDir, findings));
        } catch (IOException ignored) {
        }

        return findings;
    }

    private boolean isWorkflowFile(Path path) {
        String p = path.toString().replace('\\', '/').toLowerCase();
        return p.contains(".github/workflows/") || p.endsWith(".gitlab-ci.yml") || p.endsWith("azure-pipelines.yml");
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
                if (UNTRUSTED_EXPRESSION_PATTERN.matcher(line).find()) {
                    findings.add(RuleFinding.builder()
                            .ruleId(getRuleId())
                            .category(getCategory())
                            .severity(getSeverity())
                            .confidence(getDefaultConfidence())
                            .title("GitHub Actions Script Injection via Event Expression")
                            .description("Direct interpolation of untrusted GitHub event properties (${{ github.event... }}) inside shell steps enables arbitrary command injection.")
                            .impact("Execution of malicious shell commands inside CI runners with access to GITHUB_TOKEN and deployment secrets.")
                            .remediation("Assign untrusted expressions to intermediate environment variables (`env:`) and reference them as \"$VAR\" in shell steps.")
                            .owaspMapping(getOwaspMapping())
                            .filePath(relPath)
                            .startLine(i + 1)
                            .endLine(i + 1)
                            .evidence(line)
                            .references(List.of("https://cwe.mitre.org/data/definitions/94.html"))
                            .build());
                } else if (INSECURE_PR_TARGET_CHECKOUT.matcher(line).find()) {
                    findings.add(RuleFinding.builder()
                            .ruleId(getRuleId())
                            .category(getCategory())
                            .severity(Severity.HIGH)
                            .confidence(Confidence.HIGH)
                            .title("Untrusted PR Checkout under pull_request_target")
                            .description("Checking out untrusted pull request head code with elevated repository token permissions in pull_request_target.")
                            .impact("Allows external fork PRs to run arbitrary code with repository secret access.")
                            .remediation("Use the unprivileged 'pull_request' trigger or isolate untrusted PR execution from secrets.")
                            .owaspMapping(getOwaspMapping())
                            .filePath(relPath)
                            .startLine(i + 1)
                            .endLine(i + 1)
                            .evidence(line)
                            .references(List.of("https://cwe.mitre.org/data/definitions/94.html"))
                            .build());
                }
            }
        } catch (IOException ignored) {
        }
    }
}
