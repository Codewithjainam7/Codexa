package com.codexa.rules.security;

import com.codexa.analysis.pipeline.PipelineContext;
import com.codexa.rules.api.RuleContext;
import com.codexa.rules.api.RuleFinding;
import com.codexa.rules.iac.DockerSecretEnvRule;
import com.codexa.rules.iac.KubernetesSeccompRule;
import com.codexa.rules.iac.TerraformPublicRdsRule;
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

class ExtendedRulesTest {

    @Test
    @DisplayName("Should detect K8s Unconfined seccomp, Terraform public RDS, Python eval, and Dockerfile secret ENV")
    void shouldDetectRepoWideExtendedSecurityRules(@TempDir Path tempDir) throws IOException {
        Files.writeString(tempDir.resolve("pod.yaml"), "seccompProfile:\n  type: Unconfined\n");
        Files.writeString(tempDir.resolve("db.tf"), "publicly_accessible = true\n");
        Files.writeString(tempDir.resolve("app.py"), "def run(expr):\n    return eval(expr)\n");
        Files.writeString(tempDir.resolve("Dockerfile"), "FROM alpine:3.19\nENV DB_PASSWORD=prodSecretValue991\n");

        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        RuleContext ctx = new RuleContext(null, pCtx);

        assertEquals(1, new KubernetesSeccompRule().evaluate(ctx).size());
        assertEquals(1, new TerraformPublicRdsRule().evaluate(ctx).size());
        assertEquals(1, new PythonEvalExecRule().evaluate(ctx).size());
        assertEquals(1, new DockerSecretEnvRule().evaluate(ctx).size());
    }

    @Test
    @DisplayName("SpringCsrfDisabledRule should flag stateful CSRF disable and allow STATELESS API configs")
    void shouldRespectStatelessSessionPolicy(@TempDir Path tempDir) throws IOException {
        Path insecureCfg = tempDir.resolve("InsecureSecurityConfig.java");
        Files.writeString(insecureCfg, """
                public class InsecureSecurityConfig {
                    void configure(HttpSecurity http) throws Exception {
                        http.csrf(csrf -> csrf.disable());
                    }
                }
                """);

        Path statelessCfg = tempDir.resolve("StatelessSecurityConfig.java");
        Files.writeString(statelessCfg, """
                public class StatelessSecurityConfig {
                    void configure(HttpSecurity http) throws Exception {
                        http.csrf(csrf -> csrf.disable())
                            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
                    }
                }
                """);

        JavaAstParserService parser = new JavaAstParserService();
        ParsedJavaFile parsedInsecure = parser.parseFile(insecureCfg, "InsecureSecurityConfig.java");
        ParsedJavaFile parsedStateless = parser.parseFile(statelessCfg, "StatelessSecurityConfig.java");

        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        SpringCsrfDisabledRule rule = new SpringCsrfDisabledRule();

        List<RuleFinding> vuln = rule.evaluate(new RuleContext(parsedInsecure, pCtx));
        List<RuleFinding> safe = rule.evaluate(new RuleContext(parsedStateless, pCtx));

        assertEquals(1, vuln.size());
        assertEquals("CR-SPRING-001", vuln.get(0).ruleId());
        assertTrue(safe.isEmpty());
    }
}
