package com.codexa.rules.security;

import com.codexa.analysis.pipeline.PipelineContext;
import com.codexa.analysis.pipeline.TaintAnalysisEngine;
import com.codexa.rules.api.RuleContext;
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

class EngineV367UpgradeTest {

    @Test
    @DisplayName("Should detect StringBuilder append taint, ProcessBuilder/URL sinks, LDAP & XPath injection, and SSRF variable")
    void shouldDetectAdvancedTaintAndInjectionRules(@TempDir Path tempDir) throws IOException {
        Path svcFile = tempDir.resolve("DirectoryController.java");
        Files.writeString(svcFile, """
                public class DirectoryController {
                    void lookup(@RequestParam String user, DirContext ctx, XPath xpath, Statement stmt) throws Exception {
                        StringBuilder q = new StringBuilder("SELECT * FROM users WHERE name = '");
                        q.append(user);
                        stmt.executeQuery(q.toString());
                        new ProcessBuilder(user);
                        new URL(user);
                        ctx.search("ou=users", "(uid=" + user + ")", null);
                        xpath.evaluate("//user[@name='" + user + "']", doc);
                    }
                }
                """);

        JavaAstParserService parser = new JavaAstParserService();
        ParsedJavaFile parsed = parser.parseFile(svcFile, tempDir);
        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        RuleContext ctx = new RuleContext(parsed, pCtx);

        assertEquals(1, new LdapInjectionRule().evaluate(ctx).size());
        assertEquals(1, new XpathInjectionRule().evaluate(ctx).size());
        assertEquals(1, new SsrfVulnerabilityRule().evaluate(ctx).size());

        List<TaintAnalysisEngine.TaintSinkHit> taintHits = new TaintAnalysisEngine().analyzeMethodTaint(parsed);
        assertTrue(taintHits.stream().anyMatch(h -> "SQL_INJECTION".equals(h.sinkType())));
        assertTrue(taintHits.stream().anyMatch(h -> "COMMAND_INJECTION".equals(h.sinkType())));
        assertTrue(taintHits.stream().anyMatch(h -> "SSRF".equals(h.sinkType())));
        assertTrue(taintHits.stream().anyMatch(h -> "LDAP_INJECTION".equals(h.sinkType())));
        assertTrue(taintHits.stream().anyMatch(h -> "XPATH_INJECTION".equals(h.sinkType())));
    }

    @Test
    @DisplayName("Should suppress SSRF rule when ALLOWED_DOMAINS allowlist guard is present")
    void shouldSuppressSsrfWhenAllowlistPresent(@TempDir Path tempDir) throws IOException {
        Path safeFile = tempDir.resolve("SafeHttpService.java");
        Files.writeString(safeFile, """
                public class SafeHttpService {
                    private static final Set<String> ALLOWED_DOMAINS = Set.of("api.example.com");
                    void fetch(String targetUrl) throws Exception {
                        new URL(targetUrl);
                    }
                }
                """);

        JavaAstParserService parser = new JavaAstParserService();
        ParsedJavaFile parsed = parser.parseFile(safeFile, tempDir);
        RuleContext ctx = new RuleContext(parsed, new PipelineContext(UUID.randomUUID(), tempDir));

        assertEquals(0, new SsrfVulnerabilityRule().evaluate(ctx).size());
    }
}
