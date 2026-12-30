package com.codexa.analysis.pipeline;

import com.codexa.security.ast.ParsedJavaFile;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.MethodDeclaration;
import com.github.javaparser.ast.body.Parameter;
import com.github.javaparser.ast.body.VariableDeclarator;
import com.github.javaparser.ast.expr.AssignExpr;
import com.github.javaparser.ast.expr.MethodCallExpr;
import com.github.javaparser.ast.expr.ObjectCreationExpr;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Pattern;

/**
 * Taint Analysis Engine:
 * Performs intra-method taint tracking with word-boundary identifier matching
 * and sanitizer clearing via TaintSanitizerRecognizer.
 */
@Service
public class TaintAnalysisEngine {

    public record TaintSource(String paramName, String sourceAnnotation, int line) {}
    public record TaintPropagationStep(String fromVar, String toVar, int line, String expression) {}
    public record TaintSinkHit(String sinkType, String targetMethod, int line, String evidence, List<String> taintTrace) {}

    private static final Set<String> SOURCE_ANNOTATIONS = Set.of(
            "RequestParam", "PathVariable", "RequestBody", "RequestHeader", "ModelAttribute"
    );

    private static final Map<String, String> CRITICAL_SINKS = Map.ofEntries(
            Map.entry("executeQuery", "SQL_INJECTION"),
            Map.entry("executeUpdate", "SQL_INJECTION"),
            Map.entry("createNativeQuery", "SQL_INJECTION"),
            Map.entry("queryForList", "SQL_INJECTION"),
            Map.entry("queryForObject", "SQL_INJECTION"),
            Map.entry("exec", "COMMAND_INJECTION"),
            Map.entry("start", "COMMAND_INJECTION"),
            Map.entry("readObject", "DESERIALIZATION"),
            Map.entry("sendRedirect", "OPEN_REDIRECT"),
            Map.entry("forName", "UNSAFE_REFLECTION"),
            Map.entry("parseExpression", "SPEL_INJECTION"),
            Map.entry("create", "SSRF"),
            Map.entry("search", "LDAP_INJECTION"),
            Map.entry("evaluate", "XPATH_INJECTION")
    );

    private final TaintSanitizerRecognizer sanitizerRecognizer;

    @Autowired
    public TaintAnalysisEngine(TaintSanitizerRecognizer sanitizerRecognizer) {
        this.sanitizerRecognizer = sanitizerRecognizer;
    }

    public TaintAnalysisEngine() {
        this.sanitizerRecognizer = new TaintSanitizerRecognizer();
    }

    public List<TaintSinkHit> analyzeMethodTaint(ParsedJavaFile parsedFile) {
        List<TaintSinkHit> sinkHits = new ArrayList<>();
        if (parsedFile == null || parsedFile.getCompilationUnit().isEmpty()) {
            return sinkHits;
        }

        CompilationUnit cu = parsedFile.getCompilationUnit().get();

        cu.findAll(MethodDeclaration.class).forEach(method -> {
            Set<String> taintedVariables = new HashSet<>();
            List<String> traceLog = new ArrayList<>();

            // 1. Identify Ingress Taint Sources
            for (Parameter param : method.getParameters()) {
                boolean hasSourceAnnotation = param.getAnnotations().stream()
                        .anyMatch(a -> SOURCE_ANNOTATIONS.contains(a.getNameAsString()));
                if (hasSourceAnnotation) {
                    String paramName = param.getNameAsString();
                    taintedVariables.add(paramName);
                    int line = param.getRange().map(r -> r.begin.line).orElse(1);
                    traceLog.add(String.format("Taint Source [L%d]: Parameter '%s' marked with ingress annotation", line, paramName));
                }
            }

            if (taintedVariables.isEmpty()) {
                return;
            }

            // 2. Track Variable Propagation & Sanitization Clearing with Identifier Word Boundaries
            method.findAll(VariableDeclarator.class).forEach(varDecl -> {
                varDecl.getInitializer().ifPresent(init -> {
                    String assignedVar = varDecl.getNameAsString();
                    String initCode = init.toString();

                    if (sanitizerRecognizer.isExpressionSanitized(initCode)) {
                        taintedVariables.remove(assignedVar);
                        return;
                    }

                    boolean readsTainted = containsIdentifier(initCode, taintedVariables);
                    if (readsTainted) {
                        taintedVariables.add(assignedVar);
                        int line = varDecl.getRange().map(r -> r.begin.line).orElse(1);
                        traceLog.add(String.format("Taint Propagate [L%d]: Variable '%s' derived from tainted expression '%s'", line, assignedVar, initCode));
                    }
                });
            });

            // 2b. Track subsequent reassignments and sanitizer clearing
            method.findAll(AssignExpr.class).forEach(assign -> {
                String targetVar = assign.getTarget().toString();
                String valueCode = assign.getValue().toString();
                if (sanitizerRecognizer.isExpressionSanitized(valueCode)) {
                    taintedVariables.remove(targetVar);
                    return;
                }
                if (containsIdentifier(valueCode, taintedVariables)) {
                    taintedVariables.add(targetVar);
                    int line = assign.getRange().map(r -> r.begin.line).orElse(1);
                    traceLog.add(String.format("Taint Reassign [L%d]: Variable '%s' updated from tainted expression", line, targetVar));
                }
            });

            // 2c. Track StringBuilder/StringBuffer append() taint propagation
            method.findAll(MethodCallExpr.class).forEach(call -> {
                if ("append".equals(call.getNameAsString()) && call.getScope().isPresent() && call.getArguments().size() == 1) {
                    String scopeVar = call.getScope().get().toString();
                    String argCode = call.getArgument(0).toString();
                    if (!sanitizerRecognizer.isExpressionSanitized(argCode) && containsIdentifier(argCode, taintedVariables)) {
                        taintedVariables.add(scopeVar);
                        int line = call.getRange().map(r -> r.begin.line).orElse(1);
                        traceLog.add(String.format("Taint Append [L%d]: Buffer '%s' tainted via append(%s)", line, scopeVar, argCode));
                    }
                }
            });

            // 3. Trace into Critical Execution Sinks (MethodCallExpr + ObjectCreationExpr)
            method.findAll(ObjectCreationExpr.class).forEach(creation -> {
                String typeName = creation.getTypeAsString();
                String sinkType = "ProcessBuilder".equals(typeName) ? "COMMAND_INJECTION"
                        : "URL".equals(typeName) ? "SSRF"
                        : null;
                if (sinkType != null) {
                    for (int i = 0; i < creation.getArguments().size(); i++) {
                        String argStr = creation.getArgument(i).toString();
                        if (!sanitizerRecognizer.isExpressionSanitized(argStr) && containsIdentifier(argStr, taintedVariables)) {
                            int line = creation.getRange().map(r -> r.begin.line).orElse(1);
                            List<String> currentTrace = new ArrayList<>(traceLog);
                            currentTrace.add(String.format("Taint Sink Reached [L%d]: Instantiated 'new %s' with tainted argument '%s'", line, typeName, argStr));
                            sinkHits.add(new TaintSinkHit(sinkType, "new " + typeName, line, creation.toString(), currentTrace));
                        }
                    }
                }
            });

            method.findAll(MethodCallExpr.class).forEach(call -> {
                String methodName = call.getNameAsString();
                if (CRITICAL_SINKS.containsKey(methodName)) {
                    for (int i = 0; i < call.getArguments().size(); i++) {
                        String argStr = call.getArgument(i).toString();
                        if (sanitizerRecognizer.isExpressionSanitized(argStr)) {
                            continue;
                        }
                        if (containsIdentifier(argStr, taintedVariables)) {
                            int line = call.getRange().map(r -> r.begin.line).orElse(1);
                            List<String> currentTrace = new ArrayList<>(traceLog);
                            currentTrace.add(String.format("Taint Sink Reached [L%d]: Invoked sink '%s' with tainted argument '%s'", line, methodName, argStr));

                            sinkHits.add(new TaintSinkHit(
                                    CRITICAL_SINKS.get(methodName),
                                    methodName,
                                    line,
                                    call.toString(),
                                    currentTrace
                            ));
                        }
                    }
                }
            });
        });

        return sinkHits;
    }

    /**
     * Uses strict word-boundary identifier matching so tainted parameter 'id'
     * never accidentally matches unrelated identifiers like 'valid' or 'userId'.
     */
    private boolean containsIdentifier(String expressionCode, Set<String> taintedIdentifiers) {
        for (String id : taintedIdentifiers) {
            if (Pattern.compile("\\b" + Pattern.quote(id) + "\\b").matcher(expressionCode).find()) {
                return true;
            }
        }
        return false;
    }
}
