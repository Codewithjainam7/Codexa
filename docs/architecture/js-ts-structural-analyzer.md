# JS/TS Structural Analyzer Architecture

The CLI's JavaScript and TypeScript analyzer (`cli/src/jsAstAnalyzer.js`) provides syntax-aware static detection without external AST compiler dependencies, eliminating comment-driven false positives and catching multi-line security patterns.

## Processing Pipeline

1. **Comment Stripping (`stripJsCommentsPreserveLines`)**
   - Preserves string literals (`'...'`, `"..."`, `` `...` ``) and escaped characters while replacing `//` single-line and `/* ... */` block comments with spaces.
   - Retains exact newline counts so every reported finding maps back to its original 1-based source line.

2. **Intra-Function Variable Taint Tracking**
   - Tracks local bindings (`const`/`let`/`var`) assigned template literals or string concatenations containing `${...}` or `+` expressions (e.g., `` const q = `SELECT * FROM users WHERE id = ${id}`; ``).
   - Flags downstream sinks such as `db.query(q)`, `pool.query(q)`, `sequelize.query(q)`, `exec(cmd)`, and `execSync(cmd)`.

3. **Multi-Line Sink & JSX Detection**
   - Tracks balanced brace/parenthesis state across lines to detect multi-line `dangerouslySetInnerHTML={{ __html: ... }}` (`CR-JS-001`), SQL template queries (`CR-SQL-001`), and shell command invocations (`CR-CMD-001`).
   - Ignores safe parameterized forms (`execFile`, `spawnSync`) when no shell flag is enabled.
