package com.codexa.rules.security;

import com.codexa.analysis.pipeline.PipelineContext;
import com.codexa.analysis.pipeline.TaintAnalysisEngine;
import com.codexa.rules.api.RuleContext;
import com.codexa.rules.iac.DockerfileRootUserRule;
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

class EngineV366RulesTest {

    @Test
    @DisplayName("Should detect Dockerfile missing non-root USER instruction")
    void shouldDetectDockerfileRootUser(@TempDir Path tempDir) throws IOException {
        Files.writeString(tempDir.resolve("Dockerfile"), "FROM eclipse-temurin:21-jre\nCMD [\"java\", \"-jar\", \"app.jar\"]\n");
        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        RuleContext ctx = new RuleContext(null, pCtx);

        assertEquals(1, new DockerfileRootUserRule().evaluate(ctx).size());
    }

    @Test
    @DisplayName("Should detect SnakeYAML unsafe load, SpEL injection, Zip Slip, and SPEL_INJECTION taint")
    void shouldDetectYamlSpelZipSlipAndTaint(@TempDir Path tempDir) throws IOException {
        Path svcFile = tempDir.resolve("DangerousService.java");
        Files.writeString(svcFile, """
                public class DangerousService {
                    void process(@RequestParam String expr, ZipEntry entry) {
                        new Yaml().load(expr);
                        new SpelExpressionParser().parseExpression(expr);
                        File out = new File("/tmp", entry.getName());
                    }
                }
                """);

        JavaAstParserService parser = new JavaAstParserService();
        ParsedJavaFile parsed = parser.parseFile(svcFile, tempDir);
        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        RuleContext ctx = new RuleContext(parsed, pCtx);

        assertEquals(1, new YamlUnsafeLoadRule().evaluate(ctx).size());
        assertEquals(1, new SpelInjectionRule().evaluate(ctx).size());
        assertEquals(1, new ZipSlipRule().evaluate(ctx).size());

        List<TaintAnalysisEngine.TaintSinkHit> taintHits = new TaintAnalysisEngine().analyzeMethodTaint(parsed);
        assertTrue(taintHits.stream().anyMatch(h -> "SPEL_INJECTION".equals(h.sinkType())));
    }
}
