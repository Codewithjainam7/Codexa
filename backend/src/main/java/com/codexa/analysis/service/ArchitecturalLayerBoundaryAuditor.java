package com.codexa.analysis.service;

import com.codexa.analysis.model.Category;
import com.codexa.analysis.model.Confidence;
import com.codexa.analysis.model.Severity;
import com.codexa.rules.api.AnalysisRule;
import com.codexa.rules.api.RuleContext;
import com.codexa.rules.api.RuleFinding;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * CR-ARCH-002: Architectural Layer Boundary Inversion & Controller-to-DAO Direct Coupling.
 */
@Service
public class ArchitecturalLayerBoundaryAuditor implements AnalysisRule {

    private static final Pattern CONTROLLER_ANNOTATION = Pattern.compile(
            "@(RestController|Controller)\\b"
    );

    private static final Pattern DIRECT_REPOSITORY_IMPORT = Pattern.compile(
            "import\\s+[\\w.]+\\.(repository|dao)\\.[\\w]+;"
    );

    private static final Pattern DIRECT_REPOSITORY_INJECTION = Pattern.compile(
            "(?:private\\s+final\\s+[\\w]+(?:Repository|Dao)|@Autowired\\s+(?:private\\s+)?[\\w]+(?:Repository|Dao))"
    );

    @Override
    public String getRuleId() {
        return "CR-ARCH-002";
    }

    @Override
    public String getName() {
        return "Architectural Layer Boundary Inversion";
    }

    @Override
    public Category getCategory() {
        return Category.QUALITY;
    }

    @Override
    public Severity getSeverity() {
        return Severity.MEDIUM;
    }

    @Override
    public Confidence getDefaultConfidence() {
        return Confidence.HIGH;
    }

    @Override
    public String getOwaspMapping() {
        return "Clean Architecture / Separation of Concerns";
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
                 .forEach(path -> scanJavaFile(path, stagingDir, findings));
        } catch (IOException ignored) {
        }

        return findings;
    }

    private void scanJavaFile(Path path, Path stagingDir, List<RuleFinding> findings) {
        try {
            String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
            if (relPath.toLowerCase().contains("/test/") || relPath.toLowerCase().contains("rules/")) {
                return;
            }

            String content = Files.readString(path);
            if (!CONTROLLER_ANNOTATION.matcher(content).find() && !path.getFileName().toString().endsWith("Controller.java")) {
                return;
            }

            String[] lines = content.split("\\r?\\n");
            for (int i = 0; i < lines.length; i++) {
                String line = lines[i].trim();
                if (line.startsWith("//") || line.startsWith("*")) {
                    continue;
                }
                if (DIRECT_REPOSITORY_IMPORT.matcher(line).find() || DIRECT_REPOSITORY_INJECTION.matcher(line).find()) {
                    findings.add(RuleFinding.builder()
                            .ruleId(getRuleId())
                            .category(getCategory())
                            .severity(getSeverity())
                            .confidence(getDefaultConfidence())
                            .title("Controller Directly Injects Repository/DAO Layer")
                            .description("Presentation controller directly imports or injects database Repository/DAO components, bypassing domain service boundaries.")
                            .impact("Tight coupling, duplicated domain logic, and bypassed service authorization/transactional boundaries.")
                            .remediation("Mediate persistence access exclusively through dedicated Service components.")
                            .owaspMapping(getOwaspMapping())
                            .filePath(relPath)
                            .startLine(i + 1)
                            .endLine(i + 1)
                            .evidence(line)
                            .references(List.of("https://cwe.mitre.org/data/definitions/1061.html"))
                            .build());
                }
            }
        } catch (IOException ignored) {
        }
    }
}
