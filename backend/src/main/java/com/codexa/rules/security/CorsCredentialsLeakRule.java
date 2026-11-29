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
 * CR-CORS-002: Insecure CORS Wildcard with Credentials / Origin Reflection.
 * Detects Access-Control-Allow-Origin: * combined with Access-Control-Allow-Credentials: true,
 * arbitrary origin reflection, or Express cors({ origin: true, credentials: true }).
 */
@Component
public class CorsCredentialsLeakRule implements AnalysisRule {

    private static final Pattern CORS_WILDCARD_CREDENTIALS = Pattern.compile(
            "(?i)(?:res\\.header\\(|response\\.setHeader\\(|addHeader\\()\\s*[\"']Access-Control-Allow-Origin[\"']\\s*,\\s*[\"']\\*[\"'].*?(?:res\\.header\\(|response\\.setHeader\\(|addHeader\\()\\s*[\"']Access-Control-Allow-Credentials[\"']\\s*,\\s*[\"']true[\"']",
            Pattern.DOTALL
    );

    private static final Pattern REFLECT_ORIGIN_CREDENTIALS = Pattern.compile(
            "(?i)Access-Control-Allow-Origin[\"']\\s*,\\s*(?:req\\.headers\\[?['\"]origin['\"]?\\]?|request\\.getHeader\\([\"']Origin[\"']\\))"
    );

    private static final Pattern WEAK_ORIGIN_REGEX = Pattern.compile(
            "(?i)(?:origin\\.includes|origin\\.indexOf|origin\\.endsWith|origin\\.contains)\\s*\\([\"'][a-zA-Z0-9.-]+\\.[a-z]{2,}[\"']\\)|cors\\(\\s*\\{[^}]*origin\\s*:\\s*true[^}]*credentials\\s*:\\s*true"
    );

    @Override
    public String getRuleId() {
        return "CR-CORS-002";
    }

    @Override
    public String getName() {
        return "Insecure CORS Policy & Credential Leakage";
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
        return "A01:2021 - Broken Access Control";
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
                 .filter(p -> isApplicableSourceFile(p, stagingDir))
                 .forEach(path -> scanFile(path, stagingDir, findings));
        } catch (IOException ignored) {
        }

        return findings;
    }

    private boolean isApplicableSourceFile(Path path, Path stagingDir) {
        String rel = stagingDir.relativize(path).toString().replace('\\', '/').toLowerCase();
        if (rel.contains("/test/") || rel.contains("/tests/") || rel.contains("node_modules/") || rel.contains("rules/")) {
            return false;
        }
        String filename = path.getFileName().toString().toLowerCase();
        return filename.endsWith(".js") || filename.endsWith(".ts")
                || filename.endsWith(".java") || filename.endsWith(".py")
                || filename.endsWith(".go") || filename.endsWith(".cs");
    }

    private void scanFile(Path path, Path stagingDir, List<RuleFinding> findings) {
        try {
            String content = Files.readString(path);
            String relPath = stagingDir.relativize(path).toString().replace('\\', '/');
            String remediation = "Enforce strict domain allowlists with anchored hostname lookups. Never reflect arbitrary Origin headers alongside Allow-Credentials=true.";

            if (CORS_WILDCARD_CREDENTIALS.matcher(content).find()) {
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title("Wildcard CORS Combined with Allow-Credentials")
                        .description("Wildcard Access-Control-Allow-Origin is paired with Access-Control-Allow-Credentials: true, risking cross-origin credential theft.")
                        .impact("Unauthorized third-party origins may invoke authenticated requests and read sensitive payloads.")
                        .remediation(remediation)
                        .owaspMapping(getOwaspMapping())
                        .filePath(relPath)
                        .startLine(1)
                        .endLine(1)
                        .evidence("Access-Control-Allow-Origin: * with Access-Control-Allow-Credentials: true")
                        .references(List.of("https://cwe.mitre.org/data/definitions/942.html"))
                        .build());
            }

            String[] lines = content.split("\\r?\\n");
            for (int i = 0; i < lines.length; i++) {
                String trimmed = lines[i].trim();
                if (trimmed.startsWith("//") || trimmed.startsWith("#") || trimmed.startsWith("*")) {
                    continue;
                }
                if (REFLECT_ORIGIN_CREDENTIALS.matcher(trimmed).find()) {
                    findings.add(RuleFinding.builder()
                            .ruleId(getRuleId())
                            .category(getCategory())
                            .severity(getSeverity())
                            .confidence(getDefaultConfidence())
                            .title("CORS Origin Header Reflection")
                            .description("CORS Access-Control-Allow-Origin dynamically echoes an unvalidated client Origin header.")
                            .impact("Any external website can make credentialed requests and exfiltrate sensitive user responses.")
                            .remediation(remediation)
                            .owaspMapping(getOwaspMapping())
                            .filePath(relPath)
                            .startLine(i + 1)
                            .endLine(i + 1)
                            .evidence(trimmed)
                            .references(List.of("https://cwe.mitre.org/data/definitions/942.html"))
                            .build());
                } else if (WEAK_ORIGIN_REGEX.matcher(trimmed).find()) {
                    findings.add(RuleFinding.builder()
                            .ruleId(getRuleId())
                            .category(getCategory())
                            .severity(Severity.MEDIUM)
                            .confidence(Confidence.HIGH)
                            .title("Weak CORS Origin Validation Pattern")
                            .description("CORS origin validation relies on unanchored substring/suffix checks or permissive 'origin: true' with credentials.")
                            .impact("Bypassable origin filtering via lookalike domains (e.g. evilexample.com).")
                            .remediation("Validate origin hostname strictly against an exact allowlist set.")
                            .owaspMapping(getOwaspMapping())
                            .filePath(relPath)
                            .startLine(i + 1)
                            .endLine(i + 1)
                            .evidence(trimmed)
                            .references(List.of("https://cwe.mitre.org/data/definitions/942.html"))
                            .build());
                }
            }
        } catch (IOException ignored) {
        }
    }
}
