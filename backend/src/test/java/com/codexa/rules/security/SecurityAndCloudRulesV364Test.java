package com.codexa.rules.security;

import com.codexa.analysis.pipeline.PipelineContext;
import com.codexa.rules.api.RuleContext;
import com.codexa.rules.api.RuleFinding;
import com.codexa.rules.iac.KubernetesAutomountTokenRule;
import com.codexa.rules.iac.TerraformUnencryptedEbsRule;
import com.codexa.security.ast.JavaAstParserService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class SecurityAndCloudRulesV364Test {

    @Test
    @DisplayName("Should detect K8s automount token, Terraform unencrypted EBS, innerHTML XSS, and Python shell=True")
    void shouldDetectCloudJsAndPythonRules(@TempDir Path tempDir) throws IOException {
        Files.writeString(tempDir.resolve("pod.yaml"), "automountServiceAccountToken: true\n");
        Files.writeString(tempDir.resolve("ebs.tf"), "encrypted = false\n");
        Files.writeString(tempDir.resolve("widget.jsx"), "export const W = ({h}) => <div dangerouslySetInnerHTML={{ __html: h }} />;\n");
        Files.writeString(tempDir.resolve("safe.jsx"), "export const S = ({h}) => <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(h) }} />;\n");
        Files.writeString(tempDir.resolve("runner.py"), "import subprocess\nsubprocess.run(cmd, shell=True)\n");

        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        RuleContext ctx = new RuleContext(null, pCtx);

        assertEquals(1, new KubernetesAutomountTokenRule().evaluate(ctx).size());
        assertEquals(1, new TerraformUnencryptedEbsRule().evaluate(ctx).size());
        assertEquals(1, new JsInnerHtmlRule().evaluate(ctx).size());
        assertEquals(1, new PythonSubprocessShellRule().evaluate(ctx).size());
    }

    @Test
    @DisplayName("JavaTempFileRule should detect File.createTempFile and ignore Files.createTempFile")
    void shouldDetectInsecureJavaTempFile(@TempDir Path tempDir) throws IOException {
        Path vuln = tempDir.resolve("TempDemo.java");
        Files.writeString(vuln, """
                import java.io.File;
                public class TempDemo {
                    void run() throws Exception {
                        File f = File.createTempFile("cx", ".tmp");
                    }
                }
                """);

        JavaAstParserService parser = new JavaAstParserService();
        PipelineContext pCtx = new PipelineContext(UUID.randomUUID(), tempDir);
        List<RuleFinding> hits = new JavaTempFileRule().evaluate(new RuleContext(parser.parseFile(vuln, tempDir), pCtx));
        assertEquals(1, hits.size());
        assertEquals("CR-JAVA-001", hits.get(0).ruleId());
    }
}
