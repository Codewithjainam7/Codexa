package com.codexa.rules.security;

import com.codexa.analysis.pipeline.PipelineContext;
import com.codexa.analysis.pipeline.TaintAnalysisEngine;
import com.codexa.rules.api.RuleContext;
import com.codexa.rules.api.RuleFinding;
import com.codexa.rules.iac.TerraformPublicPortIngressRule;
import com.codexa.security.ast.JavaAstParserService;
import com.codexa.security.ast.ParsedJavaFile;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class EngineV365RulesTest {

    @Test
    @DisplayName("Should detect Terraform open DB port and GraphQL unbounded batching")
    void shouldDetectTfPortAndGraphQlBatching(@TempDir Path tempDir) throws IOException {
        Files.writeString(tempDir.resolve("sg.tf"), "from_port = 5432\ncidr_blocks = [\"0.0.0.0/0\"]\n");
        Files.writeString(tempDir.resolve("gql.ts"), "const server = { allowBatchedHttpRequests: true };\n");

        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        RuleContext ctx = new RuleContext(null, pCtx);

        assertEquals(1, new TerraformPublicPortIngressRule().evaluate(ctx).size());
        assertEquals(1, new GraphQlBatchingRule().evaluate(ctx).size());
    }

    @Test
    @DisplayName("Should detect Open Redirect, Unsafe Reflection, Insecure Cookie, and Taint sendRedirect")
    void shouldDetectJavaWebAndTaintRules(@TempDir Path tempDir) throws IOException {
        Path webFile = tempDir.resolve("WebController.java");
        Files.writeString(webFile, """
                public class WebController {
                    void handle(@RequestParam String next, HttpServletResponse response) throws Exception {
                        Class.forName(next);
                        Cookie c = new Cookie("sid", "abc");
                        c.setHttpOnly(false);
                        response.sendRedirect(next);
                    }
                }
                """);

        JavaAstParserService parser = new JavaAstParserService();
        ParsedJavaFile parsed = parser.parseFile(webFile, tempDir);
        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        RuleContext ctx = new RuleContext(parsed, pCtx);

        assertEquals(1, new SpringOpenRedirectRule().evaluate(ctx).size());
        assertEquals(1, new UnsafeReflectionRule().evaluate(ctx).size());
        assertEquals(1, new InsecureCookieFlagRule().evaluate(ctx).size());

        List<TaintAnalysisEngine.TaintSinkHit> taintHits = new TaintAnalysisEngine().analyzeMethodTaint(parsed);
        assertTrue(taintHits.stream().anyMatch(h -> "OPEN_REDIRECT".equals(h.sinkType())));
        assertTrue(taintHits.stream().anyMatch(h -> "UNSAFE_REFLECTION".equals(h.sinkType())));
    }
}
