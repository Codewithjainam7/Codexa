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
import com.github.javaparser.ast.expr.BinaryExpr;
import com.github.javaparser.ast.expr.MethodCallExpr;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * CR-SQL-002: Detects Spring JdbcTemplate query/update invocations concatenating dynamic values.
 */
@Component
public class JdbcTemplateSqlRule implements AnalysisRule {

    private static final Set<String> JDBC_METHODS = Set.of(
            "queryForObject", "queryForList", "queryForMap", "update", "execute"
    );

    private final AstSnippetExtractor snippetExtractor = new AstSnippetExtractor();

    @Override
    public String getRuleId() {
        return "CR-SQL-002";
    }

    @Override
    public String getName() {
        return "Spring JdbcTemplate Dynamic SQL Concatenation";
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
    public List<RuleFinding> evaluate(RuleContext context) {
        List<RuleFinding> findings = new ArrayList<>();
        ParsedJavaFile parsed = context.getParsedJavaFile();
        if (parsed == null || parsed.getCompilationUnit().isEmpty()) {
            return findings;
        }

        CompilationUnit cu = parsed.getCompilationUnit().get();
        cu.findAll(MethodCallExpr.class).forEach(call -> {
            if (!JDBC_METHODS.contains(call.getNameAsString()) || call.getArguments().isEmpty()) {
                return;
            }
            String scope = call.getScope().map(Object::toString).orElse("").toLowerCase();
            if (!scope.contains("jdbctemplate")) {
                return;
            }
            if (call.getArgument(0) instanceof BinaryExpr bin && bin.getOperator() == BinaryExpr.Operator.PLUS) {
                int startLine = call.getBegin().map(p -> p.line).orElse(1);
                int endLine = call.getEnd().map(p -> p.line).orElse(startLine);
                findings.add(RuleFinding.builder()
                        .ruleId(getRuleId())
                        .category(getCategory())
                        .severity(getSeverity())
                        .confidence(getDefaultConfidence())
                        .title(getName())
                        .description("JdbcTemplate call concatenates dynamic strings directly into SQL instead of passing bind parameters.")
                        .impact("Attackers can inject arbitrary SQL statements to exfiltrate or modify database records.")
                        .remediation("Pass SQL placeholders ('?') and bind user inputs as trailing varargs or Object[] parameters.")
                        .suggestedFix("jdbcTemplate.queryForList(\"SELECT * FROM users WHERE id = ?\", userId);")
                        .owaspMapping(getOwaspMapping())
                        .filePath(parsed.getRelativePath())
                        .startLine(startLine)
                        .endLine(endLine)
                        .evidence(snippetExtractor.extractNodeSnippet(call, parsed.getLines()))
                        .references(List.of("https://cwe.mitre.org/data/definitions/89.html"))
                        .build());
            }
        });

        return findings;
    }
}
