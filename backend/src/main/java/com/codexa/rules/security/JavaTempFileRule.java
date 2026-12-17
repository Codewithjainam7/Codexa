package com.codexa.rules.security;

import com.codexa.analysis.model.Category;
import com.codexa.analysis.model.Confidence;
import com.codexa.analysis.model.Severity;
import com.codexa.rules.api.AnalysisRule;
import com.codexa.rules.api.RuleContext;
import com.codexa.rules.api.RuleFinding;
import com.codexa.security.ast.AstSnippetExtractor;
import com.codexa.security.ast.ParsedJavaFile;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.expr.MethodCallExpr;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * CR-JAVA-001: Detects File.createTempFile(...) with world-readable default permissions (CWE-377).
 */
@Component
public class JavaTempFileRule implements AnalysisRule {

    private final AstSnippetExtractor snippetExtractor = new AstSnippetExtractor();

    @Override
    public String getRuleId() {
        return "CR-JAVA-001";
    }

    @Override
    public String getName() {
        return "Insecure Temporary File Creation via File.createTempFile";
    }

    @Override
    public Category getCategory() {
        return Category.SECURITY;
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
        return "A01:2021 - Broken Access Control";
    }

    @Override
    public List<RuleFinding> evaluate(RuleContext context) {
        List<RuleFinding> findings = new ArrayList<>();
        ParsedJavaFile parsed = context.getParsedJavaFile();
        if (parsed == null || parsed.getCompilationUnit().isEmpty()) {
            return findings;
        }

        CompilationUnit cu = parsed.getCompilationUnit().get();
        cu.findAll(MethodCallExpr.class).forEach(call -> {
            if (!"createTempFile".equals(call.getNameAsString())) {
                return;
            }
            String scope = call.getScope().map(Object::toString).orElse("");
            if ("File".equals(scope) || "java.io.File".equals(scope)) {
                int startLine = call.getBegin().map(p -> p.line).orElse(1);
                int endLine = call.getEnd().map(p -> p.line).orElse(startLine);
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("File.createTempFile() creates temporary files in shared /tmp directories with permissive default POSIX permissions.")
                        .impact("Local users on shared hosts can read or race temporary files containing sensitive intermediate data.")
                        .remediation("Use java.nio.file.Files.createTempFile(...) which creates files with restrictive 0600 owner-only permissions.")
                        .suggestedFix("Path tmp = Files.createTempFile(\"codexa-\", \".tmp\");")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(startLine)
                        .endLine(endLine)
                        .evidence(snippetExtractor.extractNodeSnippet(call, parsed.getLines()))
                        .references(List.of("https://cwe.mitre.org/data/definitions/377.html"))
                        .build());
            }
        });

        return findings;
    }
}
