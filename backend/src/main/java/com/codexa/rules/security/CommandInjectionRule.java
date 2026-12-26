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
import com.github.javaparser.ast.expr.Expression;
import com.github.javaparser.ast.expr.MethodCallExpr;
import com.github.javaparser.ast.expr.ObjectCreationExpr;
import com.github.javaparser.ast.expr.StringLiteralExpr;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class CommandInjectionRule implements AnalysisRule {

    private final AstSnippetExtractor snippetExtractor = new AstSnippetExtractor();

    @Override
    public String getRuleId() {
        return "CR-CMD-001";
    }

    @Override
    public String getName() {
        return "OS Command Injection";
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
        return "A05:2025 - Injection";
    }

    @Override
    public List<RuleFinding> evaluate(RuleContext context) {
        List<RuleFinding> findings = new ArrayList<>();
        ParsedJavaFile parsedFile = context.getParsedJavaFile();

        if (parsedFile == null || parsedFile.getCompilationUnit().isEmpty()) {
            return findings;
        }

        CompilationUnit cu = parsedFile.getCompilationUnit().get();

        // 1. Check Runtime.getRuntime().exec() specifically with non-literal arguments
        cu.findAll(MethodCallExpr.class).forEach(call -> {
            if ("exec".equals(call.getNameAsString()) && call.getArguments().isNonEmpty()) {
                String scopeStr = call.getScope().map(Object::toString).orElse("");
                boolean isRuntimeScope = scopeStr.contains("Runtime") || scopeStr.contains("getRuntime()");
                boolean hasDynamicArg = call.getArguments().stream().anyMatch(this::containsDynamicExpression);

                if (isRuntimeScope && hasDynamicArg) {
                    int startLine = call.getRange().map(r -> r.begin.line).orElse(1);
                    int endLine = call.getRange().map(r -> r.end.line).orElse(startLine);
                    String evidence = snippetExtractor.extractNodeSnippet(call, parsedFile.getLines());

                    findings.add(createFinding(parsedFile.getRelativePath(), startLine, endLine, evidence, "Runtime.getRuntime().exec()"));
                }
            }
        });

        // 2. Check new ProcessBuilder(...) only when arguments include dynamic variables or shell invocations
        cu.findAll(ObjectCreationExpr.class).forEach(creation -> {
            if ("ProcessBuilder".equals(creation.getTypeAsString())) {
                boolean hasDynamicArg = creation.getArguments().stream().anyMatch(this::containsDynamicExpression);
                if (hasDynamicArg) {
                    int startLine = creation.getRange().map(r -> r.begin.line).orElse(1);
                    int endLine = creation.getRange().map(r -> r.end.line).orElse(startLine);
                    String evidence = snippetExtractor.extractNodeSnippet(creation, parsedFile.getLines());

                    findings.add(createFinding(parsedFile.getRelativePath(), startLine, endLine, evidence, "ProcessBuilder"));
                }
            }
        });

        return findings;
    }

    private boolean containsDynamicExpression(Expression expr) {
        if (expr instanceof StringLiteralExpr) {
            return false;
        }
        if (expr.isArrayCreationExpr()) {
            return expr.asArrayCreationExpr().getInitializer()
                    .map(init -> init.getValues().stream().anyMatch(this::containsDynamicExpression))
                    .orElse(true);
        }
        if (expr.isBinaryExpr()) {
            var bin = expr.asBinaryExpr();
            return containsDynamicExpression(bin.getLeft()) || containsDynamicExpression(bin.getRight());
        }
        if (expr.isMethodCallExpr()) {
            MethodCallExpr mc = expr.asMethodCallExpr();
            String name = mc.getNameAsString();
            if ("of".equals(name) || "asList".equals(name)) {
                return mc.getArguments().stream().anyMatch(this::containsDynamicExpression);
            }
        }
        return true;
    }

    private RuleFinding createFinding(String filePath, int startLine, int endLine, String evidence, String mechanism) {
        return RuleFinding.builder()
                .ruleId(getRuleId())
                .category(getCategory())
                .severity(getSeverity())
                .confidence(getDefaultConfidence())
                .title("Potential OS command execution via " + mechanism)
                .description("Detected invocation of OS command execution via " + mechanism + " with non-literal arguments. Untrusted arguments allow attackers to execute arbitrary operating system commands.")
                .impact("Complete host system takeover, remote code execution (RCE), and lateral movement within the infrastructure.")
                .remediation("Avoid executing operating system commands from application logic. If external process execution is unavoidable, enforce strict argument allowlists without shell interpolation.")
                .suggestedFix("// Avoid OS execution; use standard Java NIO or strict allowlists:\n// Files.copy(source, destination);")
                .owaspMapping(getOwaspMapping())
                .filePath(filePath)
                .startLine(startLine)
                .endLine(endLine)
                .evidence(evidence)
                .references(List.of("https://owasp.org/Top10/2025/A05_2025-Injection/", "https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html"))
                .build();
    }
}
