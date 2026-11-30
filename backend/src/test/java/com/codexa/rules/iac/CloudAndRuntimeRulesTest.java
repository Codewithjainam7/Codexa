package com.codexa.rules.iac;

import com.codexa.analysis.pipeline.PipelineContext;
import com.codexa.rules.api.RuleContext;
import com.codexa.rules.api.RuleFinding;
import com.codexa.rules.security.SpringActuatorExposureRule;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class CloudAndRuntimeRulesTest {

    @Test
    @DisplayName("Should detect IAM admin attachment, Actuator wildcard, K8s hostNetwork, and Dockerfile curl|sh")
    void shouldDetectVulnerableConfigsAndIgnoreSafeComments(@TempDir Path tempDir) throws IOException {
        Files.writeString(tempDir.resolve("iam.tf"), """
                # policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
                resource "aws_iam_role_policy_attachment" "admin" {
                  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
                }
                """);
        Files.writeString(tempDir.resolve("application.properties"), """
                # management.endpoints.web.exposure.include=*
                management.endpoints.web.exposure.include=*
                """);
        Files.writeString(tempDir.resolve("pod.yaml"), """
                spec:
                  hostNetwork: true
                """);
        Files.writeString(tempDir.resolve("Dockerfile"), """
                FROM alpine:3.19
                # RUN curl https://example.com/safe.sh | sh
                RUN curl -fsSL https://example.com/install.sh | sh
                """);

        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        RuleContext ctx = new RuleContext(null, pCtx);

        List<RuleFinding> iam = new TerraformIamAdminRule().evaluate(ctx);
        assertEquals(1, iam.size());
        assertEquals("CR-IAM-002", iam.get(0).ruleId());

        List<RuleFinding> actuator = new SpringActuatorExposureRule().evaluate(ctx);
        assertEquals(1, actuator.size());
        assertEquals("CR-ACTUATOR-001", actuator.get(0).ruleId());

        List<RuleFinding> k8s = new KubernetesHostNetworkRule().evaluate(ctx);
        assertEquals(1, k8s.size());
        assertEquals("CR-K8S-003", k8s.get(0).ruleId());

        List<RuleFinding> docker = new DockerCurlPipeShellRule().evaluate(ctx);
        assertEquals(1, docker.size());
        assertEquals("CR-IAC-012", docker.get(0).ruleId());
    }
}
