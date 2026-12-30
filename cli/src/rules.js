/**
 * Codexa High-Precision Static Analysis Rules Catalog for CLI & LSP
 * Context-aware pattern & data-flow rules mapped to OWASP Top 10 (2021) and CWE.
 */

function isStaticStringConcatOnly(expr) {
  // Matches simple concatenation of pure quoted string literals e.g. "SELECT a " + "FROM b"
  const parts = expr.split(/\s*\+\s*/);
  if (parts.length < 2) return false;
  return parts.every(p => /^["'][^"']*["']\s*;?$/.test(p.trim()));
}

function isPlaceholderValue(val) {
  if (!val) return true;
  const lower = val.trim().toLowerCase();
  if (
    lower.includes("placeholder") ||
    lower.includes("example") ||
    lower.includes("your_") ||
    lower.includes("change_me") ||
    lower.includes("changeme") ||
    lower.includes("dummy") ||
    lower.includes("mock") ||
    lower.includes("sample") ||
    lower.includes("test") ||
    lower === "password" ||
    lower === "secret" ||
    lower === "12345678" ||
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("<")
  ) {
    return true;
  }
  // Low character diversity (e.g. "aaaaaaaaaaaaaaaa" or "****************")
  const uniqueChars = new Set(lower).size;
  return uniqueChars < 4;
}

const RULES = [
  {
    id: "CR-SQL-001",
    title: "SQL Injection via Dynamic String Concatenation",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-89",
    fileExtensions: [".java", ".py", ".js", ".ts", ".go"],
    check: (line, lineNum) => {
      // Never trigger on loggers, throws, or regex pattern declarations
      if (/(?:console\.|logger\.|log\.|throw\s+new\s+|Pattern\.compile|String\.format\("[^"]*\[L%d\])/.test(line)) {
        return null;
      }

      // 1. Concrete SQL statement clause (distinguishes real SQL queries from English prose like "Select user from list")
      const strictSelectRegex = /(?:["'`]|f["'])\s*(?:SELECT\s+\*\s+FROM\s+\w+|SELECT\s+[\w*,.\s()]+\s+FROM\s+\w+\s+(?:WHERE|INNER\s+JOIN|LEFT\s+JOIN|RIGHT\s+JOIN|JOIN|ORDER\s+BY|GROUP\s+BY|HAVING|LIMIT)\b|(?-i:SELECT)\s+[\w*,.\s()]+\s+(?-i:FROM)\s+\w+|INSERT\s+INTO\s+\w+\s*(?:\(|VALUES|SET)|UPDATE\s+\w+\s+SET\s+\w+\s*=|DELETE\s+FROM\s+\w+\s+WHERE\b)/i;
      const hasDynamicInterp = /(?:\+\s*[a-zA-Z_$][\w.]*|%s|\$\{[^}]+\}|f["'][^"']*\{[^}]+\}|\.format\s*\()/;
      const executePattern = /(?:executeQuery|executeUpdate|createNativeQuery|cursor\.execute|db\.query|pool\.query|knex\.raw)\s*\(/;

      if (strictSelectRegex.test(line) && hasDynamicInterp.test(line)) {
        // Skip pure static literal SQL string breaking across lines: "SELECT * FROM users " + "WHERE active = 1"
        if (!/\$\{|%s|f["']|\.format\s*\(/.test(line) && isStaticStringConcatOnly(line.split(/=/).pop() || line)) {
          return null;
        }
        return {
          description: "Detected dynamic string concatenation or interpolation inside SQL query construction.",
          remediation: "Replace dynamic string concatenation with parameterized PreparedStatement ('?') or ORM query binding."
        };
      }

      if (executePattern.test(line) && /\+\s*[a-zA-Z_$][\w.]*|\$\{/.test(line)) {
        return {
          description: "Detected dynamic expression passed directly into SQL query execution sink.",
          remediation: "Use parameterized query bindings instead of concatenating variables into SQL execution calls."
        };
      }
      return null;
    }
  },
  {
    id: "CR-CMD-001",
    title: "OS Command Injection",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-78",
    fileExtensions: [".java", ".py", ".js", ".ts", ".go"],
    check: (line, lineNum) => {
      // Static literal commands like execSync("git status") or Runtime.getRuntime().exec("ls") are low-risk unless dynamic input is interpolated
      const dynamicArg = /(?:\+|`\s*[^`]*\$\{|(?:\(|,)\s*[a-zA-Z_$][\w.]*\s*(?:,|\))|f["'][^"']*\{|%\s*(?:\(|[a-zA-Z_]))/;
      const patterns = [
        /Runtime\.getRuntime\(\)\.exec\s*\(/,
        /new\s+ProcessBuilder\s*\([^)]*\+/,
        /(?<![.\w$])(?:child_process\.)?(?:exec|execSync)\s*\(/,
        /exec\.Command\s*\(\s*["'](?:sh|bash|cmd)["']\s*,\s*["']-c["']/i,
        /os\.system\s*\(/,
        /subprocess\.(?:call|Popen|run)\s*\([^)]*shell\s*=\s*True/
      ];

      for (const p of patterns) {
        if (p.test(line)) {
          if (/execFile|spawnSync|shell\s*=\s*False/i.test(line)) continue;
          // For exec/execSync/os.system/Runtime.exec, suppress pure static string constants e.g. execSync("git status")
          if (/shell\s*=\s*True/.test(line) || /\+/.test(line) || dynamicArg.test(line.replace(/^[^(]*\(/, "("))) {
            return {
              description: "Invocation of OS command shell with dynamic or untrusted arguments enables arbitrary command execution.",
              remediation: "Use structured argument arrays (execFile / spawn / shell=False) without shell interpolation."
            };
          }
        }
      }
      return null;
    }
  },
  {
    id: "CR-SECRET-001",
    title: "Hardcoded API Key, Token, or Credential",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-798",
    fileExtensions: [".java", ".py", ".js", ".ts", ".go", ".json", ".yml", ".yaml", ".env"],
    check: (line, lineNum) => {
      if (
        line.includes("YOUR_") ||
        line.includes("EXAMPLE") ||
        line.includes("process.env") ||
        line.includes("import.meta.env") ||
        line.includes("os.getenv") ||
        line.includes("os.environ") ||
        line.includes("System.getenv") ||
        line.includes("@Value") ||
        line.includes("Pattern.compile")
      ) {
        return null;
      }
      const awsRegex = /(?<![A-Z0-9])(?:AKIA|ASIA)[0-9A-Z]{16,20}(?![A-Z0-9])/;
      const genericSecretRegex = /(?:password|secret|api_key|apikey|private_key|auth_token|access_token)\s*[:=]\s*["']([A-Za-z0-9_\-.~+/=]{16,})["']/i;
      const jwtRegex = /eyJ[A-Za-z0-9\-_=]{10,}\.[A-Za-z0-9\-_=]{10,}\.[A-Za-z0-9\-_.+/=]{10,}/;
      const cloudTokenRegex = /(?:sk-proj-[A-Za-z0-9_\-]{32,}|sk-ant-[A-Za-z0-9_\-]{32,}|AIzaSy[A-Za-z0-9_\-]{33}|(?:sk|rk)_live_[A-Za-z0-9]{24,}|xox[baprs]-[A-Za-z0-9\-]{20,}|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{50,})/;

      if (cloudTokenRegex.test(line)) {
        return {
          description: "Detected exposed high-entropy Cloud Provider API token (OpenAI/Anthropic/Gemini/Stripe/Slack/GitHub).",
          remediation: "Immediately revoke exposed token and migrate to environment variables or Cloud Secrets Manager."
        };
      }
      if (awsRegex.test(line)) {
        return {
          description: "Detected hardcoded AWS Access Key ID.",
          remediation: "Extract AWS credentials into environment variables, AWS Secrets Manager, or IAM instance roles."
        };
      }
      const genericMatch = line.match(genericSecretRegex);
      if (genericMatch && !isPlaceholderValue(genericMatch[1])) {
        return {
          description: "Detected plaintext secret assignment in source code.",
          remediation: "Externalize sensitive credentials into an environment configuration or a secure secret vault."
        };
      }
      if (jwtRegex.test(line) && line.length > 50) {
        return {
          description: "Detected hardcoded JSON Web Token (JWT).",
          remediation: "Obtain JWT tokens dynamically via authentication flows instead of embedding them in source code."
        };
      }
      return null;
    }
  },
  {
    id: "CR-PATH-001",
    title: "Path Traversal & Insecure File Access",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-22",
    fileExtensions: [".java", ".py", ".js", ".ts", ".go"],
    check: (line, lineNum, ctx) => {
      const patterns = [
        /new\s+File\s*\([^)]*(?:req\.|request\.|params\.|query\.|userInput|\+)/i,
        /fs\.(?:readFile|readFileSync|createReadStream|writeFileSync)\s*\([^)]*(?:req\.|params\.|query\.|\+)/i,
        /\bopen\s*\([^)]*(?:request\.|params\.|user_input|\+)/i,
        /(?:os\.Open|os\.ReadFile|ioutil\.ReadFile)\s*\(\s*filepath\.Join\s*\([^)]*(?:user|input|req|param|query|path)/i
      ];
      if (patterns.some(p => p.test(line))) {
        // Suppress if file performs canonical containment check near the sink
        const content = ctx?.codeContent || "";
        if (
          ((content.includes(".normalize(") || content.includes("path.resolve(")) && content.includes(".startsWith(")) ||
          (content.includes("filepath.Clean(") && content.includes("strings.HasPrefix(")) ||
          content.includes("os.OpenRoot(") ||
          content.includes("os.Root")
        ) {
          return null;
        }
        return {
          description: "Unsanitized user input utilized in file system path resolution allows directory traversal (`../`).",
          remediation: "Validate paths against a normalized canonical base directory with `path.resolve()` and verify `.startsWith(baseDir)`."
        };
      }
      return null;
    }
  },
  {
    id: "CR-DESER-001",
    title: "Insecure Java Object Deserialization",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-502",
    fileExtensions: [".java"],
    check: (line, lineNum, ctx) => {
      if (/new\s+ObjectInputStream\s*\(|\.readObject\s*\(\)|new\s+XMLDecoder\s*\(/.test(line)) {
        const content = ctx?.codeContent || "";
        if (content.includes("setObjectInputFilter") || content.includes("ObjectInputFilter")) {
          return null;
        }
        return {
          description: "Deserialization of untrusted Java object streams without ObjectInputFilter permits Remote Code Execution.",
          remediation: "Configure ObjectInputFilter allowlists or serialize using JSON / Protocol Buffers."
        };
      }
      return null;
    }
  },
  {
    id: "CR-CRYPTO-001",
    title: "Broken or Deprecated Cryptographic Algorithm",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-327",
    fileExtensions: [".java", ".py", ".js", ".ts", ".go"],
    check: (line, lineNum) => {
      const weakAlgPattern = /(?:Cipher\.getInstance\s*\(\s*["'](?:DES|DESede|RC4)|MessageDigest\.getInstance\s*\(\s*["'](?:MD5|SHA-1|MD2)["']|hashlib\.(?:md5|sha1)\s*\(|crypto\.createHash\s*\(\s*["'](?:md5|sha1)["'])/i;
      if (weakAlgPattern.test(line)) {
        return {
          description: "Detected use of collision-vulnerable or deprecated cryptographic algorithm (MD5/SHA-1/DES/RC4).",
          remediation: "Upgrade to SHA-256 / SHA-512 for hashing, or AES-GCM (256-bit) for symmetric encryption."
        };
      }
      return null;
    }
  },
  {
    id: "CR-RAND-001",
    title: "Insecure Pseudorandom Number Generator",
    category: "SECURITY",
    severity: "MEDIUM",
    cwe: "CWE-338",
    fileExtensions: [".java", ".py", ".js", ".ts"],
    check: (line, lineNum) => {
      const patterns = [
        /new\s+Random\s*\(\)/,
        /Math\.random\s*\(\)/,
        /random\.random\s*\(/
      ];
      const secContext = /\b(?:token|secret|salt|auth|otp|pin|nonce|session|apiKey|password|resetCode)\b/i;
      if (patterns.some(p => p.test(line)) && secContext.test(line)) {
        return {
          description: "Standard PRNG used in security-sensitive context (tokens/OTPs/salts) is predictable.",
          remediation: "Use a CSPRNG such as java.security.SecureRandom, Python secrets, or Node crypto.randomBytes()."
        };
      }
      return null;
    }
  },
  {
    id: "CR-CORS-001",
    title: "Permissive Wildcard CORS Configuration",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-942",
    fileExtensions: [".java", ".js", ".ts", ".py"],
    check: (line, lineNum) => {
      if (/allowedOrigins\s*\(\s*["']\*["']|allowedOrigins\s*=\s*["']\*["']|cors\(\s*\{\s*origin\s*:\s*["']\*["']/i.test(line)) {
        return {
          description: "Wildcard Access-Control-Allow-Origin ('*') allows any unauthorized third-party origin to interact with the API.",
          remediation: "Restrict allowed origins to an explicit, authenticated domain allowlist."
        };
      }
      return null;
    }
  },
  {
    id: "CR-QUAL-006",
    title: "Empty or Swallowed Catch Block",
    category: "QUALITY",
    severity: "LOW",
    cwe: "CWE-390",
    fileExtensions: [".java", ".js", ".ts", ".py"],
    check: (line, lineNum, ctx) => {
      if (/\b(?:ignored|expected)\b/i.test(line) || /catch\s*\(\s*_[a-zA-Z0-9_]*\s*\)/.test(line)) {
        return null;
      }
      if (/catch\s*\([^)]*\)\s*\{\s*\}|except\s*(?:Exception)?\s*:\s*pass\b/.test(line)) {
        return {
          description: "Empty catch/except block silently swallows exceptions, masking runtime failures.",
          remediation: "Log the exception with context or propagate a structured domain exception."
        };
      }
      if (/catch\s*\([^)]*\)\s*\{\s*$/.test(line) && Array.isArray(ctx?.codeLines)) {
        for (let k = ctx.index + 1; k < Math.min(ctx.codeLines.length, ctx.index + 8); k++) {
          const next = ctx.codeLines[k].trim();
          if (!next) continue;
          if (next === "}" || next.startsWith("}")) {
            const rawBlock = (ctx.lines || []).slice(ctx.index + 1, k).join("\n");
            if (/\b(?:ignore|ignored|expected|fallback|no-?op|intentional|malformed|best-effort)\b/i.test(rawBlock)) {
              return null;
            }
            return {
              description: "Empty catch block silently swallows exceptions without logging or rethrowing.",
              remediation: "Log the exception with context or propagate a structured domain exception."
            };
          }
          break;
        }
      }
      return null;
    }
  },
  {
    id: "CR-XXE-001",
    title: "XML External Entity (XXE) Injection",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-611",
    fileExtensions: [".java", ".py", ".js", ".ts", ".cs"],
    check: (line, lineNum, ctx) => {
      const patterns = [
        /(?:DocumentBuilderFactory|SAXParserFactory|XMLInputFactory|TransformerFactory)\.newInstance\s*\(\)/,
        /(?:xml\.etree\.ElementTree|lxml\.etree)\.parse\s*\(/,
        /xml2js\.parseString\s*\(/,
        /DtdProcessing\s*=\s*DtdProcessing\.Parse\b/,
        /new\s+(?:XmlTextReader|XmlDocument)\s*\(/
      ];
      if (patterns.some(p => p.test(line))) {
        const content = ctx?.codeContent || "";
        if (
          content.includes("disallow-doctype-decl") ||
          content.includes("FEATURE_SECURE_PROCESSING") ||
          content.includes("external-general-entities") ||
          content.includes("ACCESS_EXTERNAL_DTD") ||
          content.includes("defusedxml") ||
          (content.includes("DtdProcessing.Prohibit") && !line.includes("DtdProcessing.Parse")) ||
          (content.includes("XmlResolver = null") && !line.includes("DtdProcessing.Parse"))
        ) {
          return null;
        }
        return {
          description: "XML parser initialized without disabling DOCTYPE declarations or external entity resolution (XXE).",
          remediation: "Set feature 'http://apache.org/xml/features/disallow-doctype-decl' to true or use defusedxml."
        };
      }
      return null;
    }
  },
  {
    id: "CR-SSTI-001",
    title: "Server-Side Template Injection (SSTI)",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-1336",
    fileExtensions: [".java", ".py", ".js", ".ts"],
    check: (line, lineNum) => {
      const patterns = [
        /(?:render_template_string|jinja2\.Template)\s*\([^)]*(?:\+|req|param|input|f["'])/,
        /(?:nunjucks\.renderString|handlebars\.compile|pug\.compile|ejs\.render)\s*\([^)]*(?:\+|req\.|param|input)/,
        /cfg\.getTemplate\s*\([^)]*\+/
      ];
      if (patterns.some(p => p.test(line))) {
        return {
          description: "Dynamic user input concatenated into template string enables Server-Side Template Injection (RCE).",
          remediation: "Load static template files and pass dynamic user parameters exclusively through isolated context objects."
        };
      }
      return null;
    }
  },
  {
    id: "CR-JWT-001",
    title: "Insecure JWT Verification / None Algorithm Acceptance",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-347",
    fileExtensions: [".java", ".py", ".js", ".ts", ".go"],
    check: (line, lineNum) => {
      const patterns = [
        /parseClaimsJwt\s*\(/,
        /jwt\.decode\s*\([^)]*(?:verify\s*:\s*false|verify_signature\s*=\s*False|complete\s*:\s*true)/i,
        /options\s*=\s*\{[^}]*verify_signature["']?\s*:\s*False/i,
        /algorithms\s*:\s*\[[^\]]*['"]none['"][^\]]*\]/i
      ];
      if (patterns.some(p => p.test(line))) {
        return {
          description: "Detected disabled JWT signature verification or acceptance of the insecure 'none' algorithm.",
          remediation: "Enforce cryptographic signature validation with jwt.verify() and explicit algorithm allowlists (RS256/HS256)."
        };
      }
      return null;
    }
  },
  {
    id: "CR-REDOS-001",
    title: "Regular Expression Denial of Service (ReDoS)",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-1333",
    fileExtensions: [".java", ".py", ".js", ".ts", ".go"],
    check: (line, lineNum) => {
      // Extract only actual regex constructors or regex literals (ignoring URLs like https:// or markdown)
      const nestedQuantifier = /\([^()]*[+*][^()]*\)(?:[+*]|\{\d+,\})/;
      const ctorMatch = line.match(/(?:new\s+RegExp|RegExp|Pattern\.compile|re\.compile)\s*\(\s*r?["']([^"']+)["']/);
      if (ctorMatch && nestedQuantifier.test(ctorMatch[1])) {
        return {
          description: "Catastrophic backtracking regular expression with nested quantifiers risks thread exhaustion (ReDoS).",
          remediation: "Eliminate nested quantifiers, use atomic grouping or non-backtracking patterns, and bound input length."
        };
      }
      const litMatch = line.match(/(?:^|[=:(,!\s])\/(?!\/|\*)([^/\n]+)\/[gimsuy]*/);
      if (litMatch && nestedQuantifier.test(litMatch[1])) {
        return {
          description: "Catastrophic backtracking regular expression literal with nested quantifiers risks thread exhaustion (ReDoS).",
          remediation: "Eliminate nested quantifiers and clamp input length prior to regex matching."
        };
      }
      return null;
    }
  },
  {
    id: "CR-RSC-001",
    title: "Unauthenticated Next.js Server Action Mutation",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-306",
    fileExtensions: [".js", ".ts", ".jsx", ".tsx"],
    check: (line, lineNum, ctx) => {
      const trimmed = line.trim();
      if (trimmed === "'use server';" || trimmed === '"use server";' || trimmed === "'use server'" || trimmed === '"use server"') {
        const content = ctx?.codeContent || "";
        // Skip false alarms if caller verifies session/authentication inside the server action file
        if (/(?:auth\s*\(|getServerSession|getSession|verifySession|currentUser|auth\.getUser|requireAuth)/i.test(content)) {
          return null;
        }
        if (/export\s+async\s+function\s+/i.test(content)) {
          return {
            description: "Next.js 'use server' file exports Server Actions without visible caller authentication checks.",
            remediation: "Verify user session with auth() / getServerSession() inside every exported Server Action and validate inputs via Zod."
          };
        }
      }
      return null;
    }
  },
  {
    id: "CR-IAC-007",
    title: "Overly Permissive IAM Wildcard Policy",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-732",
    fileExtensions: [".tf", ".json", ".yml", ".yaml"],
    check: (line, lineNum) => {
      if (/(?:["']Action["']\s*:\s*(?:\[\s*["']\*["']\s*\]|["']\*["'])|actions\s*=\s*\[\s*["']\*["']\s*\])/i.test(line)) {
        return {
          description: "IAM policy grants wildcard permissions ('*'), violating the principle of least privilege.",
          remediation: "Scope IAM actions to explicit minimal API operations required by the service."
        };
      }
      return null;
    }
  },
  {
    id: "CR-IAC-008",
    title: "Public Cloud Storage Bucket Exposure",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-284",
    fileExtensions: [".tf", ".json", ".yml", ".yaml"],
    check: (line, lineNum) => {
      if (/(?:acl\s*=\s*["']public-read(?:-write)?["']|block_public_acls\s*=\s*false)/i.test(line)) {
        return {
          description: "Storage bucket configured with public-read permissions or disabled S3 block public access.",
          remediation: "Enforce aws_s3_bucket_public_access_block with all public-access block flags set to true."
        };
      }
      return null;
    }
  },
  {
    id: "CR-LLM-003",
    title: "Insecure AI Agent Autonomous Tool Execution",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-74",
    fileExtensions: [".py", ".js", ".ts", ".java"],
    check: (line, lineNum) => {
      const patterns = [
        /(?:BashProcess|PythonREPL|TerminalTool|ShellTool|SystemTool|execute_shell|run_bash|eval_code)\s*\(/i,
        /(?:child_process\.exec|os\.system|subprocess\.call)\s*\([^)]*(?:response|completion|message|tool_call)/i
      ];
      if (patterns.some(p => p.test(line))) {
        return {
          description: "Autonomous AI Agent binds LLM outputs directly into OS shells or REPLs without human confirmation.",
          remediation: "Enforce Human-in-the-Loop (HITL) approval gates and isolate tool execution in ephemeral sandboxes."
        };
      }
      return null;
    }
  },
  {
    id: "CR-CRYPTO-002",
    title: "Insecure Cipher Mode (ECB) or Static IV",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-326",
    fileExtensions: [".java", ".py", ".js", ".ts", ".go"],
    check: (line, lineNum) => {
      if (/(?:AES\/ECB|DES\/ECB|Blowfish\/ECB)/i.test(line)) {
        return {
          description: "Detected ECB cipher mode which leaks plaintext block patterns.",
          remediation: "Upgrade to AES-GCM (AES/GCM/NoPadding) authenticated encryption with fresh random IV."
        };
      }
      if (/new\s+IvParameterSpec\s*\(\s*(?:new\s+byte\[|STATIC_IV)/i.test(line)) {
        return {
          description: "Static initialization vector (IV) compromises semantic ciphertext confidentiality.",
          remediation: "Generate a fresh cryptographically random IV per encryption operation via SecureRandom."
        };
      }
      return null;
    }
  },
  {
    id: "CR-GRAPHQL-001",
    title: "GraphQL Depth Limiting & Introspection Exposure",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-770",
    fileExtensions: [".js", ".ts", ".java", ".py"],
    check: (line, lineNum, ctx) => {
      if (/new\s+(?:ApolloServer)\s*\(|(?:createYoga|graphqlHTTP)\s*\(/.test(line)) {
        const content = ctx?.codeContent || "";
        if (/(?:depthLimit|maxQueryDepth|queryComplexity|validationRules)/i.test(content)) {
          return null;
        }
        return {
          description: "GraphQL server initialized without query depth limiting, risking recursive query DoS.",
          remediation: "Add validationRules: [depthLimit(6)] and disable introspection in production."
        };
      }
      if (/introspection\s*:\s*true\b/i.test(line) && !line.includes("!==")) {
        return {
          description: "GraphQL introspection explicitly enabled, exposing full internal schema to clients.",
          remediation: "Set introspection: process.env.NODE_ENV !== 'production'."
        };
      }
      return null;
    }
  },
  {
    id: "CR-WEBSOCKET-001",
    title: "Insecure WebSocket Origin Validation (CSWSH)",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-1385",
    fileExtensions: [".js", ".ts", ".java", ".go"],
    check: (line, lineNum) => {
      if (/(?:setAllowedOrigins\s*\(\s*["']\*["']\)|checkOrigin\s*:\s*func\([^)]*\)\s*bool\s*\{\s*return\s+true)/i.test(line)) {
        return {
          description: "WebSocket connection accepts wildcard or unverified origins, exposing users to CSWSH.",
          remediation: "Validate the incoming Origin header against an explicit domain allowlist during handshake."
        };
      }
      return null;
    }
  },
  {
    id: "CR-GRPC-001",
    title: "gRPC Plaintext Channel & Unauthenticated Service",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-319",
    fileExtensions: [".java", ".go", ".py", ".ts"],
    check: (line, lineNum) => {
      if (/(?:\.usePlaintext\s*\(\)|insecure\.NewCredentials\(\))/.test(line)) {
        return {
          description: "gRPC channel configured without TLS encryption (usePlaintext / insecure credentials).",
          remediation: "Enforce TLS channel credentials or Mutual TLS (mTLS) for all gRPC communications."
        };
      }
      return null;
    }
  },
  {
    id: "CR-REDIS-001",
    title: "Redis Command & Lua Script Injection",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-94",
    fileExtensions: [".java", ".js", ".ts", ".py"],
    check: (line, lineNum) => {
      if (/(?:redis|jedis|client)\.(?:eval|evalsha)\s*\([^)]*(?:\+\s*[a-zA-Z_$]|`[^`]*\$\{)/i.test(line)) {
        return {
          description: "Dynamic string interpolation in Redis eval() enables Lua script injection.",
          remediation: "Pass user parameters strictly through dedicated KEYS and ARGV argument arrays."
        };
      }
      return null;
    }
  },
  {
    id: "CR-NOSQL-001",
    title: "NoSQL Operator Injection & $where Execution",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-943",
    fileExtensions: [".js", ".ts", ".py", ".java"],
    check: (line, lineNum) => {
      if (/\$where\s*:\s*(?:`[^`]*\$\{|f["'][^"']*\{|["'][^"']*["']\s*\+)/i.test(line)) {
        return {
          description: "Dynamic string concatenation inside MongoDB $where clause allows server-side JavaScript injection.",
          remediation: "Avoid $where; utilize structured query operators with validated field types."
        };
      }
      if (/(?:\.findOne|\.find|\.deleteMany|\.updateOne)\s*\(\s*req\.body\b/i.test(line)) {
        return {
          description: "Raw req.body passed directly to NoSQL query allows operator injection ({ $ne: null }) auth bypass.",
          remediation: "Extract and cast explicit scalar fields before passing to database queries."
        };
      }
      return null;
    }
  },
  {
    id: "CR-RACE-001",
    title: "TOCTOU Race Condition on Shared Resources",
    category: "SECURITY",
    severity: "MEDIUM",
    cwe: "CWE-367",
    fileExtensions: [".js", ".ts", ".java", ".py"],
    check: (line, lineNum, ctx) => {
      if (/(?:fs\.existsSync|\.createNewFile|\.exists\(\)|os\.path\.exists)\s*\(/.test(line)) {
        // Require a matching non-atomic mutating file op within the next 5 lines (eliminates read-only existence check FPs)
        const lines = ctx?.codeLines;
        if (!lines) return null;
        const idx = ctx.index;
        const mutatingRegex = /(?:fs\.writeFileSync|fs\.unlinkSync|fs\.mkdirSync|\.createNewFile\(\)|\.delete\(\)|os\.remove\(|os\.unlink\()/;
        for (let k = idx + 1; k <= Math.min(lines.length - 1, idx + 5); k++) {
          if (mutatingRegex.test(lines[k])) {
            return {
              description: "File presence check followed closely by filesystem mutation creates a TOCTOU race condition.",
              remediation: "Perform atomic creation operations (e.g. StandardOpenOption.CREATE_NEW or 'wx' flag) directly."
            };
          }
        }
      }
      return null;
    }
  },
  {
    id: "CR-MEMORY-001",
    title: "Unclosed Stream or Native Resource Leak",
    category: "QUALITY",
    severity: "MEDIUM",
    cwe: "CWE-775",
    fileExtensions: [".java", ".py"],
    check: (line, lineNum, ctx) => {
      if (ctx?.ext === ".java" && /new\s+(?:FileInputStream|FileOutputStream|BufferedReader)\s*\(/.test(line)) {
        if (/\btry\s*\(/.test(line) || (ctx.index > 0 && /\btry\s*\(/.test(ctx.codeLines[ctx.index - 1]))) {
          return null;
        }
        return {
          description: "Java stream opened outside try-with-resources risks file descriptor exhaustion.",
          remediation: "Wrap stream resource declaration inside try (...) try-with-resources block."
        };
      }
      if (ctx?.ext === ".py" && /(?:^|\s|=)open\s*\([^)]+\)/.test(line) && !/^\s*with\s+/.test(line)) {
        return {
          description: "Python file opened without 'with' context manager risks unclosed file descriptors.",
          remediation: "Use 'with open(...) as f:' for deterministic resource cleanup."
        };
      }
      return null;
    }
  },
  {
    id: "CR-K8S-001",
    title: "Kubernetes HostPath Mount & Node Escapes",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-284",
    fileExtensions: [".yaml", ".yml"],
    check: (line, lineNum, ctx) => {
      if (/path\s*:\s*["']?\/(?:etc|var\/run\/docker\.sock|proc|sys|root)(?:["'\s]|$)/i.test(line)) {
        const surrounding = ctx?.codeLines
          ? ctx.codeLines.slice(Math.max(0, ctx.index - 3), ctx.index + 1).join("\n")
          : "hostPath";
        if (/hostPath/i.test(surrounding)) {
          return {
            description: "Kubernetes hostPath mount exposes sensitive node host path directly to container.",
            remediation: "Replace hostPath with isolated PersistentVolumeClaims (PVC) or emptyDir."
          };
        }
      }
      return null;
    }
  },
  {
    id: "CR-HELM-001",
    title: "Hardcoded Secrets in Helm values.yaml",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-312",
    fileExtensions: [".yaml", ".yml"],
    check: (line, lineNum) => {
      const m = line.match(/(?:password|dbPassword|rootPassword)\s*:\s*["']([a-zA-Z0-9_\-+=]{6,})["']/i);
      if (m && !line.includes("{{") && !isPlaceholderValue(m[1])) {
        return {
          description: "Plaintext database password or token declared in Helm values configuration.",
          remediation: "Reference external Kubernetes Secrets or utilize helm-secrets (Mozilla SOPS)."
        };
      }
      return null;
    }
  },
  {
    id: "CR-SUPPLY-001",
    title: "Dependency Confusion & Supply Chain Insecurity",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-829",
    fileExtensions: [".conf", ".txt", ".npmrc", ".json"],
    check: (line, lineNum) => {
      if (/extra-index-url\s*=\s*https?:\/\/pypi\.org/i.test(line)) {
        return {
          description: "Using extra-index-url with public PyPI risks Dependency Confusion package substitution.",
          remediation: "Use a unified internal package repository proxy instead of extra-index-url."
        };
      }
      return null;
    }
  },
  {
    id: "CR-DEAD-001",
    title: "Dead Code & Unreachable Branch Detection",
    category: "QUALITY",
    severity: "LOW",
    cwe: "CWE-561",
    fileExtensions: [".js", ".ts", ".java", ".py", ".go"],
    check: (line, lineNum) => {
      if (/if\s*\(\s*(?:false|0\s*==\s*1)\s*\)/i.test(line)) {
        return {
          description: "Branch guarded by constant false condition will never execute (Dead Code).",
          remediation: "Remove dead branch and unreachable statements."
        };
      }
      return null;
    }
  },
  {
    id: "CR-HTTP-001",
    title: "HTTP Request Smuggling & Header Desync",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-444",
    fileExtensions: [".js", ".ts", ".java", ".conf", ".go", ".py", ".rs"],
    check: (line, lineNum) => {
      if (/setHeader\s*\(\s*["'](?:Transfer-Encoding|Content-Length)["']/i.test(line) || /proxy_set_header\s+Connection\s+["']?\$http_connection/i.test(line)) {
        return {
          description: "Manual Transfer-Encoding / Content-Length setting or unvalidated hop-by-hop forwarding risks HTTP Request Smuggling.",
          remediation: "Let web server framework handle chunking and framing deterministically; enforce HTTP/2 end-to-end."
        };
      }
      return null;
    }
  },
  {
    id: "CR-PROTO-001",
    title: "Server-Side Prototype Pollution via Dynamic Key Assignment",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-1321",
    fileExtensions: [".js", ".ts"],
    check: (line, lineNum, ctx) => {
      if (/(?:\[['"]__proto__['"]\]|target\[k(?:ey)?\]\s*=\s*source\[k(?:ey)?\]|target\[prop\]\s*=\s*source\[prop\])/i.test(line)) {
        const nearby = ctx?.codeLines
          ? ctx.codeLines.slice(Math.max(0, ctx.index - 4), ctx.index + 1).join("\n")
          : line;
        if (/(?:hasOwn|hasOwnProperty|__proto__|Object\.create\(null\))/.test(nearby) && !/\[['"]__proto__['"]\]\s*=/.test(line)) {
          return null;
        }
        return {
          description: "Unsanitized dynamic bracket property assignment allows prototype pollution into Object.prototype.",
          remediation: "Filter out '__proto__' and 'constructor' keys before recursive assignment, or use Object.create(null)."
        };
      }
      return null;
    }
  },
  {
    id: "CR-OAUTH-001",
    title: "OAuth2 Open Redirect & Missing PKCE",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-601",
    fileExtensions: [".js", ".ts", ".java", ".py"],
    check: (line, lineNum) => {
      if (/redirect_uri\s*=\s*(?:req\.(?:query|params)|request\.(?:args|GET)|searchParams\.get\(['"]redirect_uri['"]\)|query\.redirect_uri|["'][^"']*\*["'])/i.test(line)) {
        return {
          description: "OAuth2 redirect_uri dynamically resolved from untrusted input allows authorization code theft.",
          remediation: "Enforce exact string matching against pre-registered client redirect URIs and require PKCE."
        };
      }
      return null;
    }
  },
  {
    id: "CR-DESER-002",
    title: "Polyglot Insecure Deserialization (Python/Node/PHP/Ruby)",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-502",
    fileExtensions: [".py", ".js", ".ts", ".php", ".rb"],
    check: (line, lineNum) => {
      if (/(?:pickle\.loads?|yaml\.load\s*\([^)]*\)(?!.*(?:SafeLoader|CSafeLoader))|serialize\.unserialize|Marshal\.load|\bunserialize\s*\()/i.test(line)) {
        return {
          description: "Insecure object deserialization allows arbitrary remote code execution via gadget chains.",
          remediation: "Use safe data formats (JSON) or enforce yaml.safe_load / json_decode."
        };
      }
      return null;
    }
  },
  {
    id: "CR-CORS-002",
    title: "Insecure CORS Policy & Credential Leakage",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-942",
    fileExtensions: [".js", ".ts", ".java", ".py", ".go", ".cs"],
    check: (line, lineNum) => {
      if (
        /Access-Control-Allow-Origin["']\s*,\s*(?:req\.headers\[?['"]origin['"]?\]?|request\.getHeader\(['"]Origin['"]\))/i.test(line) ||
        /(?:origin\.includes|origin\.indexOf|origin\.endsWith)\s*\(['"][a-zA-Z0-9.-]+\.[a-z]{2,}['"]\)/i.test(line) ||
        /cors\(\s*\{[^}]*origin\s*:\s*true[^}]*credentials\s*:\s*true/i.test(line)
      ) {
        return {
          description: "CORS configuration reflects arbitrary Origin header or uses weak suffix matching, risking cross-origin credential theft.",
          remediation: "Enforce strict domain allowlists with anchored exact-match regex or explicit set lookups."
        };
      }
      return null;
    }
  },
  {
    id: "CR-K8S-002",
    title: "Kubernetes Secret Ingestion via Environment Variables",
    category: "SECURITY",
    severity: "MEDIUM",
    cwe: "CWE-526",
    fileExtensions: [".yaml", ".yml"],
    check: (line, lineNum, ctx) => {
      if (/(?:secretKeyRef|secretRef)\s*:/i.test(line) && !line.includes("{{- if")) {
        const content = ctx?.codeContent || "";
        if (!content.includes("apiVersion") && !content.includes("kind:")) {
          return null;
        }
        return {
          description: "Secret referenced in container environment variables, exposing secrets to child processes, crash dumps, and /proc.",
          remediation: "Mount sensitive credentials as read-only volume mounts (mode 0400) or use CSI Secret Store driver."
        };
      }
      return null;
    }
  },
  {
    id: "CR-IAC-009",
    title: "Dockerfile SUID Escalation & Sudo Package Installation",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-250",
    fileExtensions: ["dockerfile", ".dockerfile"],
    check: (line, lineNum) => {
      if (/chmod\s+(?:[ug]\+s|[1-7]?[4-7][0-7]{2})/.test(line) || /(?:apt-get|apk|yum|dnf)\s+.*(?:install|add).*?\bsudo\b/i.test(line) || /NOPASSWD\s*:\s*ALL/i.test(line)) {
        return {
          description: "Granting SUID bits or installing sudo inside container images violates least privilege and allows privilege escalation.",
          remediation: "Strip SUID permissions, remove sudo package, and switch to non-root USER."
        };
      }
      return null;
    }
  },
  {
    id: "CR-IAC-010",
    title: "Terraform RDS Unencrypted Storage & KMS Rotation Disabled",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-311",
    fileExtensions: [".tf", ".tfvars"],
    check: (line, lineNum) => {
      if (/storage_encrypted\s*=\s*false/i.test(line) || /publicly_accessible\s*=\s*true/i.test(line) || /enable_key_rotation\s*=\s*false/i.test(line) || /deletion_window_in_days\s*=\s*[1-6]\b/i.test(line)) {
        return {
          description: "Terraform configuration disables database storage encryption, exposes RDS publicly, or sets KMS key deletion window below 7 days.",
          remediation: "Enable storage_encrypted, set publicly_accessible = false, enable KMS rotation, and set deletion window >= 7 days."
        };
      }
      return null;
    }
  },
  {
    id: "CR-IAC-011",
    title: "Insecure CloudFront Viewer Protocol Policy",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-319",
    fileExtensions: [".tf", ".json", ".yaml"],
    check: (line, lineNum) => {
      if (/viewer_protocol_policy\s*=\s*["']allow-all["']/i.test(line)) {
        return {
          description: "CloudFront viewer protocol policy 'allow-all' permits unencrypted plain HTTP traffic.",
          remediation: "Enforce viewer_protocol_policy = 'redirect-to-https' or 'https-only'."
        };
      }
      return null;
    }
  },
  {
    id: "CR-CICD-001",
    title: "CI/CD Pipeline Script Injection & Untrusted Checkout",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-94",
    fileExtensions: [".yml", ".yaml"],
    check: (line, lineNum) => {
      if (/\$\{\{\s*github\.event\.(?:issue|pull_request|comment)\.(?:title|body|head\.ref)/i.test(line)) {
        return {
          description: "Untrusted GitHub Actions event context interpolated directly into script block allows command injection.",
          remediation: "Map the event expression to an intermediate environment variable (env:) and refer to it as $VAR."
        };
      }
      if (/ref\s*:\s*\$\{\{\s*github\.event\.pull_request\.head\.(?:sha|ref)/i.test(line)) {
        return {
          description: "Checking out untrusted pull request code with elevated repository token permissions in pull_request_target.",
          remediation: "Use standard 'pull_request' trigger or avoid checking out untrusted head commit with elevated token permissions."
        };
      }
      return null;
    }
  },
  {
    id: "CR-ARCH-002",
    title: "Architectural Layer Boundary Inversion",
    category: "QUALITY",
    severity: "MEDIUM",
    cwe: "CWE-1061",
    fileExtensions: [".java", ".ts", ".js"],
    check: (line, lineNum, ctx) => {
      const isControllerFile = (ctx?.fileName && /Controller\./i.test(ctx.fileName)) || /@(?:RestController|Controller)\b/.test(ctx?.codeContent || "");
      if (isControllerFile && /(?:import\s+[\w.]+\.(?:repository|dao)\.|(?:Repository|Dao)\s+[a-zA-Z_])/.test(line)) {
        return {
          description: "Controller directly references Repository or DAO component, bypassing service domain boundary.",
          remediation: "Encapsulate data access within Service classes and inject Services into Controllers."
        };
      }
      return null;
    }
  },
  {
    id: "CR-THREAD-001",
    title: "ThreadLocal Context Leakage & Missing Cleanup",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-404",
    fileExtensions: [".java"],
    check: (line, lineNum, ctx) => {
      if (/(?:ThreadLocal|InheritableThreadLocal)<.*>\s+\w+\s*=/.test(line)) {
        const content = ctx?.codeContent || "";
        if (/\.(?:remove|clearContext)\s*\(/.test(content)) {
          return null;
        }
        return {
          description: "ThreadLocal variable initialized without explicit .remove() cleanup in thread-pool architecture.",
          remediation: "Always clean up ThreadLocal state inside a finally block: finally { threadLocal.remove(); }."
        };
      }
      return null;
    }
  },
  {
    id: "CR-PARAM-001",
    title: "Mass Assignment / Over-Posting to Data Models",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-915",
    fileExtensions: [".js", ".ts", ".py"],
    check: (line, lineNum) => {
      if (
        /Object\.assign\s*\(\s*(?:req\.user|user|session|account)\s*,\s*req\.body\)/i.test(line) ||
        /(?:User|Account|prisma\.\w+)\.(?:create|update|upsert)\s*\(\s*(?:\{\s*data\s*:\s*)?req\.body\b/i.test(line)
      ) {
        return {
          description: "Unfiltered request body passed directly into stateful entity, permitting privilege escalation via Mass Assignment.",
          remediation: "Pick or validate explicit allowed fields using schema validation (Zod/Joi) or dedicated DTOs."
        };
      }
      return null;
    }
  },
  {
    id: "CR-PARAM-003",
    title: "Client/Server Open Redirect via Unvalidated Parameter",
    category: "SECURITY",
    severity: "MEDIUM",
    cwe: "CWE-601",
    fileExtensions: [".js", ".ts", ".jsx", ".tsx"],
    check: (line, lineNum) => {
      if (/(?:res\.redirect|window\.location\.(?:assign|replace))\s*\(\s*(?:req\.(?:query|params)|searchParams\.get)/i.test(line)) {
        return {
          description: "Unvalidated destination URL parameter used directly in HTTP or DOM redirect enables phishing attacks.",
          remediation: "Enforce strict allowlists or relative path prefixes (/^\\/(?!\\/)/) for redirect destinations."
        };
      }
      return null;
    }
  },
  {
    id: "CR-SSRF-002",
    title: "Cloud Metadata IMDSv1 Exposure & Link-Local SSRF",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-918",
    fileExtensions: [".java", ".js", ".ts", ".py", ".go", ".tf"],
    check: (line, lineNum) => {
      if (/(?:169\.254\.169\.254|metadata\.google\.internal|100\.100\.100\.200)/i.test(line) ||
          /http_tokens\s*=\s*["']optional["']/i.test(line)) {
        return {
          description: "Direct cloud metadata link-local IP reference or optional IMDSv2 token enforcement exposes instance IAM credentials.",
          remediation: "Enforce IMDSv2 (http_tokens = 'required') and block 169.254.0.0/16 in outbound HTTP clients."
        };
      }
      return null;
    }
  },
  {
    id: "CR-S3-002",
    title: "Terraform S3 Bucket Server-Side Encryption Missing",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-311",
    fileExtensions: [".tf"],
    check: (line, lineNum) => {
      if (/sse_algorithm\s*=\s*["']none["']/i.test(line) || /server_side_encryption_enabled\s*=\s*false/i.test(line)) {
        return {
          description: "Terraform object storage configuration explicitly disables server-side encryption.",
          remediation: "Enable SSE-KMS (sse_algorithm = 'aws:kms') with customer-managed KMS keys."
        };
      }
      return null;
    }
  },
  {
    id: "CR-GHA-002",
    title: "Unpinned Third-Party GitHub Action (Mutable Tag)",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-829",
    fileExtensions: [".yml", ".yaml"],
    check: (line, lineNum) => {
      if (/^\s*-?\s*uses\s*:\s*(?!actions\/|github\/|\.\/)[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+@(?:v\d+(?:\.\d+)*|main|master|latest)\b/i.test(line)) {
        return {
          description: "Third-party GitHub Action referenced via mutable tag or branch instead of immutable 40-char commit SHA.",
          remediation: "Pin third-party GitHub Actions to a full 40-character commit SHA hash."
        };
      }
      return null;
    }
  },
  {
    id: "CR-JWT-002",
    title: "Weak or Hardcoded JWT HMAC Signing Secret",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-321",
    fileExtensions: [".java", ".js", ".ts", ".py"],
    check: (line, lineNum) => {
      if (/(?:jwt\.sign|signWith|hmacShaKeyFor)\s*\([^)]*["'](?:secret|mysecret|changeme|password|123456|dev-secret|test-key|supersecret)["']/i.test(line)) {
        return {
          description: "JWT HMAC signing function uses a predictable hardcoded dictionary secret vulnerable to offline brute force.",
          remediation: "Load a 256-bit+ cryptographic key or asymmetric RS256/ES256 private key from Secrets Manager."
        };
      }
      return null;
    }
  },
  {
    id: "CR-IAM-002",
    title: "Cloud IAM Administrator Policy Attachment",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-269",
    fileExtensions: [".tf", ".json", ".yml", ".yaml"],
    check: (line) => {
      if (/(?:arn:aws:iam::aws:policy\/AdministratorAccess|"Resource"\s*:\s*"\*"|resources\s*=\s*\[\s*"\*"\s*\])/i.test(line)) {
        return {
          description: "IAM policy attaches AdministratorAccess or unrestricted wildcard resource scope ('*'), granting full account control.",
          remediation: "Replace AdministratorAccess with scoped least-privilege IAM policies targeting explicit resource ARNs."
        };
      }
      return null;
    }
  },
  {
    id: "CR-ACTUATOR-001",
    title: "Spring Boot Actuator Wildcard Exposure",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-215",
    fileExtensions: [".properties", ".yml", ".yaml"],
    check: (line, lineNum, ctx) => {
      if (/management\.endpoints\.web\.exposure\.include\s*[:=]\s*['"]?\*['"]?/i.test(line)) {
        return {
          description: "All Spring Boot Actuator endpoints are exposed via wildcard ('*'), potentially leaking /env and /heapdump.",
          remediation: "Restrict management.endpoints.web.exposure.include to 'health,info' behind authenticated network policies."
        };
      }
      const isAppYaml = ctx?.fileName && /application[\w.-]*\.ya?ml$/i.test(ctx.fileName);
      if (isAppYaml && /^\s*include\s*:\s*['"]?\*['"]?/i.test(line) && /exposure\s*:/i.test(ctx.codeContent || "")) {
        return {
          description: "Spring Boot Actuator YAML configuration exposes all management endpoints via wildcard ('*').",
          remediation: "Restrict exposure.include to 'health,info' and protect management routes."
        };
      }
      return null;
    }
  },
  {
    id: "CR-K8S-003",
    title: "Kubernetes Pod Host Namespace Escape Risk",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-250",
    fileExtensions: [".yml", ".yaml"],
    check: (line) => {
      if (/^\s*(?:hostNetwork|hostPID|hostIPC)\s*:\s*true\b/i.test(line)) {
        return {
          description: "Kubernetes workload shares hostNetwork, hostPID, or hostIPC namespace, breaking pod isolation.",
          remediation: "Remove host namespace sharing or set hostNetwork/hostPID/hostIPC to false."
        };
      }
      return null;
    }
  },
  {
    id: "CR-IAC-012",
    title: "Unverified Remote Script Execution in Dockerfile",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-494",
    fileExtensions: ["dockerfile", ".dockerfile"],
    check: (line) => {
      if (/\b(?:curl|wget)\b[^|\n]*\|\s*(?:sudo\s+)?(?:ba)?sh\b/i.test(line)) {
        return {
          description: "Dockerfile pipes a remote curl/wget payload directly into sh/bash without SHA-256 verification.",
          remediation: "Download the script locally, validate sha256sum -c against a pinned digest, and execute explicitly."
        };
      }
      return null;
    }
  },
  {
    id: "CR-AUTH-001",
    title: "Missing Access Control on Sensitive Endpoint",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-862",
    fileExtensions: [".java"],
    check: (line, lineNum, ctx) => {
      const m = line.match(/@(?:PostMapping|PutMapping|DeleteMapping|PatchMapping|GetMapping)\s*(?:\(([^)]*)\))?/);
      if (!m) return null;
      const content = ctx?.codeContent || "";
      if (!/@(?:RestController|Controller)\b/.test(content)) return null;
      if (/@(?:PreAuthorize|Secured|RolesAllowed|PermitAll)\b/.test(content) || content.includes("SecurityContextHolder")) {
        return null;
      }
      const routePath = (m[1] || "").toLowerCase();
      const windowCode = (ctx?.codeLines || []).slice(Math.max(0, ctx.index - 2), Math.min((ctx?.codeLines || []).length, ctx.index + 6)).join("\n");
      if (/getHeader\s*\(/i.test(windowCode)) return null;
      const isSensitivePath = /(?:\/admin|\/manage|\/billing|\/payment|\/roles|\/permissions|\/delete)/i.test(routePath) ||
        /@RequestMapping\s*\([^)]*(?:\/admin|\/manage|\/billing|\/payment)/i.test(content);
      const isSensitiveMethod = /public\s+\S+\s+(?:delete|remove|destroy|purge|grant|revoke|setAdmin|updateRole)[A-Za-z0-9_]*\s*\(/i.test(windowCode);
      if (isSensitivePath || isSensitiveMethod) {
        return {
          description: "Sensitive Spring controller endpoint lacks explicit authorization enforcement (@PreAuthorize, @Secured, or @RolesAllowed).",
          remediation: "Add @PreAuthorize(\"hasRole('ADMIN')\") or enforce role-based access control on the endpoint or controller class."
        };
      }
      return null;
    }
  },
  {
    id: "CR-RUST-001",
    title: "Undocumented Rust Unsafe Block",
    category: "QUALITY",
    severity: "MEDIUM",
    cwe: "CWE-242",
    fileExtensions: [".rs"],
    check: (line, lineNum, ctx) => {
      if (/\bunsafe\s*\{/.test(line)) {
        const rawWindow = (ctx?.lines || []).slice(Math.max(0, ctx.index - 3), ctx.index + 1).join("\n");
        if (/\/\/\s*SAFETY\s*:/i.test(rawWindow)) {
          return null;
        }
        return {
          description: "Rust 'unsafe' block lacks a preceding '// SAFETY:' comment documenting upheld memory invariants.",
          remediation: "Eliminate the unsafe block or document pointer/aliasing preconditions with a '// SAFETY:' comment immediately above."
        };
      }
      return null;
    }
  },
  {
    id: "CR-IAC-001",
    title: "Dockerfile Root User Execution",
    category: "SECURITY",
    severity: "MEDIUM",
    cwe: "CWE-250",
    fileExtensions: ["dockerfile", ".dockerfile"],
    check: (line, lineNum, ctx) => {
      if (/^\s*USER\s+(?:root|0)\b/i.test(line)) {
        return {
          description: "Container explicitly runs as root (UID 0), increasing container breakout blast radius.",
          remediation: "Create and switch to a non-root user (e.g., USER nonroot:nonroot) prior to ENTRYPOINT/CMD."
        };
      }
      if (/^\s*(?:ENTRYPOINT|CMD)\b/i.test(line)) {
        const content = ctx?.codeContent || "";
        if (!/^\s*USER\s+(?!root\b|0\b)\S+/im.test(content)) {
          return {
            description: "Dockerfile defines ENTRYPOINT/CMD without switching to a non-root USER.",
            remediation: "Add a non-root USER directive before ENTRYPOINT or CMD."
          };
        }
      }
      return null;
    }
  },
  {
    id: "CR-IAC-003",
    title: "Kubernetes Privileged Container Escalation",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-250",
    fileExtensions: [".yml", ".yaml"],
    check: (line) => {
      if (/^\s*(?:privileged|allowPrivilegeEscalation)\s*:\s*true\b/i.test(line)) {
        return {
          description: "Kubernetes container grants privileged mode or privilege escalation, risking node compromise.",
          remediation: "Set privileged: false and allowPrivilegeEscalation: false in securityContext."
        };
      }
      return null;
    }
  },
  {
    id: "CR-K8S-004",
    title: "Kubernetes Unconfined Seccomp or AppArmor Profile",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-250",
    fileExtensions: [".yml", ".yaml"],
    check: (line) => {
      if (/(?:type\s*:\s*Unconfined|apparmor\.security\.beta\.kubernetes\.io\/[^:]+:\s*unconfined)/i.test(line)) {
        return {
          description: "Kubernetes workload sets seccompProfile or AppArmor profile to Unconfined.",
          remediation: "Configure securityContext.seccompProfile.type to RuntimeDefault or Localhost."
        };
      }
      return null;
    }
  },
  {
    id: "CR-TF-001",
    title: "Terraform Database Public Accessibility Enabled",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-284",
    fileExtensions: [".tf", ".tf.json"],
    check: (line) => {
      if (/^\s*(?:publicly_accessible\s*=\s*true|ipv4_enabled\s*=\s*true)\b/i.test(line)) {
        return {
          description: "Cloud database instance exposes a public internet endpoint.",
          remediation: "Set publicly_accessible = false and isolate DB endpoints inside private VPC subnets."
        };
      }
      return null;
    }
  },
  {
    id: "CR-SPRING-001",
    title: "Spring Security CSRF Protection Disabled in Stateful Context",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-352",
    fileExtensions: [".java"],
    check: (line, lineNum, ctx) => {
      if (/(?:\.csrf\s*\([^)]*AbstractHttpConfigurer::disable[^)]*\)|\.csrf\s*\([^)]*->[^)]*\.disable\s*\(\)|\.csrf\s*\(\)\s*\.disable\s*\(\))/.test(line)) {
        const content = ctx?.codeContent || "";
        if (content.includes("SessionCreationPolicy.STATELESS")) {
          return null;
        }
        return {
          description: "Spring Security disables CSRF protection without configuring SessionCreationPolicy.STATELESS.",
          remediation: "Enable CookieCsrfTokenRepository or enforce SessionCreationPolicy.STATELESS."
        };
      }
      return null;
    }
  },
  {
    id: "CR-PY-001",
    title: "Python Dynamic Code Execution via eval() or exec()",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-95",
    fileExtensions: [".py"],
    check: (line) => {
      if (line.includes("literal_eval") || /^\s*def\s+/.test(line)) return null;
      if (/(?<![.\w])(?:eval|exec)\s*\(\s*(?!['"][^'"]*['"]\s*\))[^)]+\)/.test(line)) {
        return {
          description: "Python eval() or exec() invoked on dynamic non-literal input risks arbitrary code execution.",
          remediation: "Replace eval() with ast.literal_eval() or json.loads()."
        };
      }
      return null;
    }
  },
  {
    id: "CR-IAC-013",
    title: "Hardcoded Secret Baked Into Dockerfile ENV or ARG",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-798",
    fileExtensions: ["dockerfile", ".dockerfile"],
    check: (line) => {
      const m = line.match(/^\s*(?:ENV|ARG)\s+[A-Z0-9_]*(?:PASSWORD|SECRET|API_KEY|TOKEN|PRIVATE_KEY)[A-Z0-9_]*\s*=\s*["']?([^\s"'$]{6,})["']?/i);
      if (m && !isPlaceholderValue(m[1])) {
        return {
          description: "Dockerfile embeds a credential default inside ENV or ARG, exposing it in image layers.",
          remediation: "Supply secrets at runtime or via BuildKit --mount=type=secret."
        };
      }
      return null;
    }
  },
  {
    id: "CR-GHA-003",
    title: "GitHub Actions Broad write-all Token Permissions",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-269",
    fileExtensions: [".yml", ".yaml"],
    check: (line, lineNum, ctx) => {
      const normalized = (ctx?.fileName || "").toLowerCase();
      if (/^\s*permissions\s*:\s*write-all\b/i.test(line) && (normalized.endsWith(".yml") || normalized.endsWith(".yaml"))) {
        return {
          description: "GitHub Actions workflow grants broad write-all GITHUB_TOKEN permissions.",
          remediation: "Enforce least-privilege job permissions (e.g., permissions: { contents: read })."
        };
      }
      return null;
    }
  },
  {
    id: "CR-SQL-002",
    title: "Spring JdbcTemplate Dynamic SQL Concatenation",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-89",
    fileExtensions: [".java"],
    check: (line) => {
      if (/jdbcTemplate\.(?:queryForObject|queryForList|queryForMap|update|execute)\s*\(\s*(?:"[^"]*"|'[^']*')\s*\+/i.test(line)) {
        return {
          description: "JdbcTemplate query concatenates dynamic expressions directly into SQL instead of using bind parameters.",
          remediation: "Replace string concatenation with '?' placeholders and bind arguments via varargs."
        };
      }
      return null;
    }
  },
  {
    id: "CR-CRYPTO-003",
    title: "JWT Builder Missing Token Expiration Claim",
    category: "SECURITY",
    severity: "MEDIUM",
    cwe: "CWE-613",
    fileExtensions: [".java"],
    check: (line, lineNum, ctx) => {
      if (/Jwts\.builder\s*\(\)/.test(line)) {
        const content = ctx?.codeContent || "";
        if (!content.includes("setExpiration") && !content.includes(".expiration(")) {
          return {
            description: "Jwts.builder() constructs JWT tokens without setting an expiration claim.",
            remediation: "Configure .expiration(...) with a short-lived TTL and refresh token rotation."
          };
        }
      }
      return null;
    }
  },
  {
    id: "CR-K8S-006",
    title: "Kubernetes ServiceAccount Token Automount Enabled",
    category: "SECURITY",
    severity: "MEDIUM",
    cwe: "CWE-269",
    fileExtensions: [".yml", ".yaml"],
    check: (line) => {
      if (/^\s*automountServiceAccountToken\s*:\s*true\b/i.test(line)) {
        return {
          description: "Kubernetes Pod/ServiceAccount enables automountServiceAccountToken: true, exposing API tokens inside pods.",
          remediation: "Set automountServiceAccountToken: false unless the container calls the Kubernetes API."
        };
      }
      return null;
    }
  },
  {
    id: "CR-TF-002",
    title: "Terraform Unencrypted Block Storage Volume",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-311",
    fileExtensions: [".tf", ".tf.json"],
    check: (line) => {
      if (/^\s*encrypted\s*=\s*false\b/i.test(line)) {
        return {
          description: "Terraform EBS/disk resource disables encryption-at-rest (encrypted = false).",
          remediation: "Set encrypted = true and configure a KMS key."
        };
      }
      return null;
    }
  },
  {
    id: "CR-JAVA-001",
    title: "Insecure Temporary File Creation via File.createTempFile",
    category: "SECURITY",
    severity: "MEDIUM",
    cwe: "CWE-377",
    fileExtensions: [".java"],
    check: (line) => {
      if (/\bFile\.createTempFile\s*\(/.test(line)) {
        return {
          description: "File.createTempFile() uses permissive default directory permissions in shared temp folders.",
          remediation: "Use java.nio.file.Files.createTempFile(...) for owner-only 0600 permissions."
        };
      }
      return null;
    }
  },
  {
    id: "CR-JS-001",
    title: "Unsafe DOM HTML Injection (innerHTML / dangerouslySetInnerHTML)",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-79",
    fileExtensions: [".js", ".jsx", ".ts", ".tsx"],
    check: (line) => {
      if (/(?:dangerouslySetInnerHTML\s*=\s*\{\{\s*__html\s*:|\.innerHTML\s*=)/.test(line) && !line.includes("DOMPurify.sanitize")) {
        return {
          description: "Raw HTML inserted via innerHTML or dangerouslySetInnerHTML without DOMPurify sanitization.",
          remediation: "Sanitize HTML strings with DOMPurify.sanitize(...) or render plain React text nodes."
        };
      }
      return null;
    }
  },
  {
    id: "CR-PY-002",
    title: "Python Subprocess Invocation with shell=True / os.system",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-78",
    fileExtensions: [".py"],
    check: (line) => {
      if (/(?:subprocess\.(?:run|Popen|call|check_output|check_call)\s*\([^)]*shell\s*=\s*True|\bos\.system\s*\()/.test(line)) {
        return {
          description: "Python executes an OS shell via subprocess(..., shell=True) or os.system().",
          remediation: "Use subprocess.run([...], shell=False) with an explicit argument list."
        };
      }
      return null;
    }
  },
  {
    id: "CR-REDIRECT-001",
    title: "Unvalidated Open Redirect in Controller or Servlet",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-601",
    fileExtensions: [".java", ".js", ".ts", ".py"],
    check: (line, lineNum, ctx) => {
      const content = ctx?.codeContent || "";
      if (content.includes("ALLOWED_REDIRECT_HOSTS") || content.includes("isAllowedRedirect")) return null;
      if (/(?:return\s+["']redirect:["']\s*\+\s*[a-zA-Z_]|sendRedirect\s*\(\s*(?!["'])[^)]+\)|res\.redirect\s*\(\s*(?:req\.|query\.|params\.|body\.|[a-zA-Z_][a-zA-Z0-9_]*\s*\)))/i.test(line)) {
        return {
          description: "HTTP redirect target is constructed from dynamic input without host allowlist validation.",
          remediation: "Validate redirect destinations against relative paths or a strict host allowlist."
        };
      }
      return null;
    }
  },
  {
    id: "CR-REFLECT-001",
    title: "Unsafe Dynamic Reflection via Class.forName",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-470",
    fileExtensions: [".java"],
    check: (line) => {
      if (/Class\.forName\s*\(\s*(?!["'])[^)]+\)/.test(line)) {
        return {
          description: "Class.forName() accepts a non-literal class name expression, risking arbitrary class loading.",
          remediation: "Resolve permitted implementations via a static Map<String, Class<?>> allowlist."
        };
      }
      return null;
    }
  },
  {
    id: "CR-COOKIE-001",
    title: "Insecure Cookie Configuration (HttpOnly / Secure Disabled)",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-614",
    fileExtensions: [".java", ".js", ".ts", ".py"],
    check: (line) => {
      if (/(?:\.setHttpOnly\s*\(\s*false\s*\)|\.setSecure\s*\(\s*false\s*\)|(?:httpOnly|secure)\s*:\s*false\b)/i.test(line)) {
        return {
          description: "Cookie configuration explicitly disables HttpOnly or Secure flags.",
          remediation: "Set httpOnly: true, secure: true, and sameSite: 'lax' or 'strict'."
        };
      }
      return null;
    }
  },
  {
    id: "CR-TF-003",
    title: "Terraform Public 0.0.0.0/0 Ingress on Sensitive Admin or DB Port",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-284",
    fileExtensions: [".tf"],
    check: (line, lineNum, ctx) => {
      if (/\b(?:from_port|to_port)\s*=\s*(?:22|3389|5432|3306|27017|6379)\b/i.test(line)) {
        const nearby = (ctx?.codeLines || []).slice(Math.max(0, ctx.index - 2), ctx.index + 6).join("\n");
        if (nearby.includes("0.0.0.0/0") || nearby.includes("::/0")) {
          return {
            description: "Security group rule opens sensitive SSH/RDP/Database port to 0.0.0.0/0.",
            remediation: "Restrict cidr_blocks to private VPC or VPN ranges."
          };
        }
      }
      return null;
    }
  },
  {
    id: "CR-GRAPHQL-002",
    title: "GraphQL Unbounded Batching Attack Exposure",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-770",
    fileExtensions: [".js", ".ts", ".java", ".py"],
    check: (line, lineNum, ctx) => {
      if (/(?:allowBatchedHttpRequests|batching)\s*:\s*true\b/i.test(line)) {
        const content = ctx?.codeContent || "";
        if (!content.includes("maxBatchSize") && !content.includes("batchLimit")) {
          return {
            description: "GraphQL server enables HTTP batching without a maxBatchSize or cost limiter.",
            remediation: "Disable allowBatchedHttpRequests or configure an explicit maxBatchSize."
          };
        }
      }
      return null;
    }
  },
  {
    id: "CR-CORS-003",
    title: "CORS Wildcard Origin Combined with Credentials",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-942",
    fileExtensions: [".js", ".ts", ".java", ".py"],
    check: (line, lineNum, ctx) => {
      if (/\borigin\s*:\s*["']\*["']/i.test(line)) {
        const nearby = (ctx?.codeLines || []).slice(Math.max(0, ctx.index - 2), ctx.index + 5).join("\n");
        if (/\bcredentials\s*:\s*true\b/i.test(nearby)) {
          return {
            description: "CORS policy allows wildcard origin '*' alongside credentials: true.",
            remediation: "Restrict origin to an explicit allowlist of trusted domains or set credentials: false."
          };
        }
      }
      return null;
    }
  },
  {
    id: "CR-DESER-003",
    title: "Unsafe YAML Deserialization Without SafeLoader",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-502",
    fileExtensions: [".py", ".java"],
    check: (line) => {
      if (/\byaml\.load\s*\(/i.test(line) && !/SafeLoader|CSafeLoader/i.test(line)) {
        return {
          description: "Python yaml.load() invoked without SafeLoader permits arbitrary object instantiation.",
          remediation: "Use yaml.safe_load(...) or pass Loader=yaml.SafeLoader."
        };
      }
      if (/new\s+Yaml\s*\(\s*\)\s*\.load\s*\(/i.test(line)) {
        return {
          description: "SnakeYAML new Yaml().load() uses unrestricted constructor enabling RCE.",
          remediation: "Instantiate Yaml with new SafeConstructor(new LoaderOptions())."
        };
      }
      return null;
    }
  },
  {
    id: "CR-SSRF-003",
    title: "Outbound HTTP Request with Unvalidated User URL",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-918",
    fileExtensions: [".js", ".ts"],
    check: (line) => {
      if (/\b(?:fetch|axios\.(?:get|post|put|delete|request))\s*\([^)]*\breq\.(?:query|params|body)\b/.test(line)) {
        return {
          description: "Outbound HTTP request receives unvalidated URL directly from request input.",
          remediation: "Validate target host against an allowlist and block private/metadata IP ranges."
        };
      }
      return null;
    }
  },
  {
    id: "CR-SPEL-001",
    title: "Spring Expression Language (SpEL) Injection",
    category: "SECURITY",
    severity: "CRITICAL",
    cwe: "CWE-917",
    fileExtensions: [".java"],
    check: (line) => {
      if (/parseExpression\s*\(/.test(line) && !/parseExpression\s*\(\s*"[^"]*"\s*\)/.test(line)) {
        return {
          description: "SpelExpressionParser.parseExpression() evaluates a non-literal expression.",
          remediation: "Use SimpleEvaluationContext or avoid parsing untrusted expressions."
        };
      }
      return null;
    }
  },
  {
    id: "CR-ZIP-001",
    title: "Archive Extraction Path Traversal (Zip Slip)",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-22",
    fileExtensions: [".java", ".py"],
    check: (line, lineNum, ctx) => {
      if (/ZipEntry\b|getNextEntry\s*\(|zipfile\.ZipFile/.test(line)) {
        const nearby = (ctx?.codeLines || []).slice(ctx.index, ctx.index + 10).join("\n");
        if (/(?:getName|extractall)\s*\(/.test(nearby) && !/(?:startsWith|normalize|toRealPath|commonpath)/.test(nearby)) {
          return {
            description: "Archive entry extraction lacks canonical destination prefix validation.",
            remediation: "Resolve destination path canonically and verify it startsWith(targetDir)."
          };
        }
      }
      return null;
    }
  },
  {
    id: "CR-DOCKER-002",
    title: "Dockerfile Runs Container as Root Without USER Instruction",
    category: "SECURITY",
    severity: "MEDIUM",
    cwe: "CWE-250",
    fileExtensions: ["dockerfile"],
    check: (line, lineNum, ctx) => {
      if (ctx?.index === 0 && !/^\s*USER\s+(?!root\b)\S+/im.test(ctx?.codeContent || "")) {
        return {
          description: "Dockerfile does not switch to a non-root USER.",
          remediation: "Add a dedicated non-root user (e.g., USER appuser) before ENTRYPOINT/CMD."
        };
      }
      return null;
    }
  },
  {
    id: "CR-LDAP-001",
    title: "LDAP Filter Injection via Unescaped JNDI Search",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-90",
    fileExtensions: [".java"],
    check: (line, lineNum, ctx) => {
      if (/\.search\s*\([^)]*(?:\+|String\.format)/.test(line)) {
        const content = ctx?.codeContent || "";
        if (content.includes("DirContext") || content.includes("LdapContext") || content.includes("ldap")) {
          return {
            description: "JNDI DirContext.search() constructs an LDAP filter using dynamic concatenation.",
            remediation: "Use parameterized search filters ('(uid={0})') or LdapEncoder.filterEncode()."
          };
        }
      }
      return null;
    }
  },
  {
    id: "CR-XPATH-001",
    title: "XPath Expression Injection",
    category: "SECURITY",
    severity: "HIGH",
    cwe: "CWE-643",
    fileExtensions: [".java"],
    check: (line) => {
      if (/xpath\.(?:compile|evaluate)\s*\([^)]*\+/i.test(line)) {
        return {
          description: "XPath expression is dynamically concatenated without XPathVariableResolver.",
          remediation: "Bind dynamic values through XPathVariableResolver instead of concatenating strings."
        };
      }
      return null;
    }
  }
];

module.exports = {
  RULES,
  getRuleById: (id) => RULES.find(r => r.id === id),
  getRulesForExtension: (ext) => RULES.filter(r => r.fileExtensions.includes(ext.toLowerCase()))
};
