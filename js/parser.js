/* ==========================================================================
       MODULE 3: PYTHON AST PARSER
       ========================================================================== */
    const Parser = (function() {
      function parse(tokens, sourceCode) {
        let cur = 0;
        const lines = sourceCode.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

        function peek() { return tokens[cur] || { type: 'EOF' }; }
        function prev() { return tokens[cur - 1]; }
        function isAtEnd() { return peek().type === 'EOF'; }
        function advance() { if (!isAtEnd()) cur++; return prev(); }
        function check(type) { if (isAtEnd()) return false; return peek().type === type; }

        function match(...types) {
          for (const t of types) {
            if (check(t)) { advance(); return true; }
          }
          return false;
        }

        function consume(type, message) {
          if (check(type)) return advance();
          const p = peek();
          const err = new Error(`Line ${p.line || '?'}: SyntaxError: ${message}`);
          err.line = p.line;
          throw err;
        }

        function parseProgram() {
          const stmts = [];
          while (!isAtEnd()) {
            while (match('NEWLINE')) {}
            if (isAtEnd()) break;
            stmts.push(parseStatement());
          }
          return { type: 'Program', body: stmts };
        }

        function parseBlock() {
          consume(':', "expected colon ':' at end of line");
          consume('NEWLINE', 'expected newline after colon');
          consume('INDENT', 'expected indented block');
          const stmts = [];
          while (!check('DEDENT') && !isAtEnd()) {
            while (match('NEWLINE')) {}
            if (check('DEDENT') || isAtEnd()) break;
            stmts.push(parseStatement());
          }
          consume('DEDENT', 'expected unindent at end of block');
          return stmts;
        }

        function parseStatement() {
          if (check('INDENT')) {
            const indToken = advance();
            const err = new Error(`Line ${indToken.line}: IndentationError: unexpected indent (line starts with ${indToken.value} extra spaces). In Python, lines cannot be indented unless they are inside a block (such as after 'if', 'for', 'while', or 'def').`);
            err.line = indToken.line;
            err.name = 'IndentationError';
            throw err;
          }
          if (check('DEDENT')) {
            const dedToken = advance();
            const err = new Error(`Line ${dedToken.line}: IndentationError: unindent does not match any outer indentation level.`);
            err.line = dedToken.line;
            err.name = 'IndentationError';
            throw err;
          }

          const p = peek();