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
import com.github.javaparser.ast.expr.StringLiteralExpr;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * CR-REFLECT-001: Detects dynamic Class.forName(expr) loading arbitrary classes without allowlisting.
 */
@Component
public class UnsafeReflectionRule implements AnalysisRule {

    private final AstSnippetExtractor snippetExtractor = new AstSnippetExtractor();

    @Override
    public String getRuleId() {
        return "CR-REFLECT-001";
    }

    @Override
    public String getName() {
        return "Unsafe Dynamic Reflection via Class.forName";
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
        return Confidence.MEDIUM;
    }

    @Override
    public String getOwaspMapping() {
        return "A03:2021 - Injection";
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
            if (!"forName".equals(call.getNameAsString()) || call.getArguments().isEmpty()) {
                return;
            }
            String scope = call.getScope().map(Object::toString).orElse("");
            if (!("Class".equals(scope) || "java.lang.Class".equals(scope))) {
                return;
            }
            if (!(call.getArgument(0) instanceof StringLiteralExpr)) {
                int startLine = call.getBegin().map(p -> p.line).orElse(1);
                int endLine = call.getEnd().map(p -> p.line).orElse(startLine);
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("Class.forName() accepts a non-literal class name expression, risking arbitrary gadget class instantiation.")
                        .impact("Attackers controlling class name parameters can trigger static initializers or instantiate dangerous classpath gadgets.")
                        .remediation("Map user-facing identifiers through a strict enum or Map<String, Class<?>> allowlist.")
                        .suggestedFix("Class<?> impl = ALLOWED_HANDLERS.get(handlerKey);")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(startLine)
                        .endLine(endLine)
                        .evidence(snippetExtractor.extractNodeSnippet(call, parsed.getLines()))
                        .references(List.of("https://cwe.mitre.org/data/definitions/470.html"))
                        .build());
            }
        });

        return findings;
    }
}
