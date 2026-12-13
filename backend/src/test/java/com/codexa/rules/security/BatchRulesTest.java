package com.codexa.rules.security;

import com.codexa.analysis.pipeline.PipelineContext;
import com.codexa.rules.api.RuleContext;
import com.codexa.rules.api.RuleFinding;
import com.codexa.rules.iac.DockerHealthcheckRule;
import com.codexa.rules.iac.KubernetesResourceLimitsRule;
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

class BatchRulesTest {

    @Test
    @DisplayName("Should detect Docker missing HEALTHCHECK, GHA write-all, and K8s missing resource limits")
    void shouldDetectOperationalAndCiCdRules(@TempDir Path tempDir) throws IOException {
        Files.writeString(tempDir.resolve("Dockerfile"), "FROM alpine:3.19\nENTRYPOINT [\"app\"]\n");
        Path wfDir = tempDir.resolve(".github/workflows");
        Files.createDirectories(wfDir);
        Files.writeString(wfDir.resolve("ci.yml"), "name: CI\npermissions: write-all\n");
        Files.writeString(tempDir.resolve("deploy.yaml"), "kind: Deployment\nspec:\n  template:\n    spec:\n      containers:\n      - name: api\n");

        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        RuleContext ctx = new RuleContext(null, pCtx);

        assertEquals(1, new DockerHealthcheckRule().evaluate(ctx).size());
        assertEquals(1, new GitHubPermissionsRule().evaluate(ctx).size());
        assertEquals(1, new KubernetesResourceLimitsRule().evaluate(ctx).size());
    }

    @Test
    @DisplayName("Should detect JdbcTemplate SQL concatenation and JWT builder missing expiration")
    void shouldDetectJdbcTemplateSqlAndMissingJwtExpiration(@TempDir Path tempDir) throws IOException {
        Path repoFile = tempDir.resolve("UserDao.java");
        Files.writeString(repoFile, """
                public class UserDao {
                    void load(JdbcTemplate jdbcTemplate, String name) {
                        jdbcTemplate.queryForList("SELECT * FROM users WHERE name = '" + name + "'");
                    }
                }
                """);
        Path jwtFile = tempDir.resolve("TokenIssuer.java");
        Files.writeString(jwtFile, """
                public class TokenIssuer {
                    String issue() {
                        return Jwts.builder().setSubject("user").compact();
                    }
                }
                """);

        JavaAstParserService parser = new JavaAstParserService();
        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);

        List<RuleFinding> sqlHits = new JdbcTemplateSqlRule().evaluate(new RuleContext(parser.parseFile(repoFile, tempDir), pCtx));
        assertEquals(1, sqlHits.size());
        assertEquals("CR-SQL-002", sqlHits.get(0).ruleId());

        List<RuleFinding> jwtHits = new WeakJwtExpirationRule().evaluate(new RuleContext(parser.parseFile(jwtFile, tempDir), pCtx));
        assertEquals(1, jwtHits.size());
        assertEquals("CR-CRYPTO-003", jwtHits.get(0).ruleId());
    }
}
