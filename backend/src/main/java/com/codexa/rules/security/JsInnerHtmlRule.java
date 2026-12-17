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
 * CR-JS-001: Detects unsafe DOM HTML injection via dangerouslySetInnerHTML or innerHTML without DOMPurify.
 */
@Component
public class JsInnerHtmlRule implements AnalysisRule {

    private static final Pattern UNSAFE_HTML_SINK = Pattern.compile(
            "(?:dangerouslySetInnerHTML\\s*=\\s*\\{\\{\\s*__html\\s*:|\\.innerHTML\\s*=)"
    );

    @Override
    public String getRuleId() {
        return "CR-JS-001";
    }

    @Override
    public String getName() {
        return "Unsafe DOM HTML Injection (innerHTML / dangerouslySetInnerHTML)";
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
        return "A03:2021 - Injection";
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
                if (!(name.endsWith(".js") || name.endsWith(".jsx") || name.endsWith(".ts") || name.endsWith(".tsx"))) {
                    return;
                }
                try {
                    List<String> lines = Files.readAllLines(path);
                    String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
                    for (int i = 0; i < lines.size(); i++) {
                        String trimmed = lines.get(i).trim();
                        if (trimmed.startsWith("//") || trimmed.startsWith("*")) continue;
                        if (UNSAFE_HTML_SINK.matcher(trimmed).find() && !trimmed.contains("DOMPurify.sanitize")) {
                            findings.add(RuleFinding.builder()
                                    .ruleId(getRuleId())
                                    .category(getCategory())
                                    .severity(getSeverity())
                                    .confidence(getDefaultConfidence())
                                    .title(getName())
                                    .description("Raw HTML string written to innerHTML or React dangerouslySetInnerHTML without DOMPurify sanitization.")
                                    .impact("Enables DOM-based Cross-Site Scripting (XSS) and session token theft in client browsers.")
                                    .remediation("Render structured React JSX text nodes or sanitize HTML with DOMPurify.sanitize(...) prior to insertion.")
                                    .suggestedFix("dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }}")
                                    .owaspMapping(getOwaspMapping())
                                    .filePath(relPath)
                                    .startLine(i + 1)
                                    .endLine(i + 1)
                                    .evidence(trimmed)
                                    .references(List.of("https://cwe.mitre.org/data/definitions/79.html"))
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
