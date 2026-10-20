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
          const line = p.line;
          const rawText = lines[line - 1] ? lines[line - 1].trim() : '';

          if (match('if')) {
            const branches = [];
            const ifCond = parseExpression();
            const ifBody = parseBlock();
            branches.push({ cond: ifCond, body: ifBody, line });

            while (match('elif')) {
              const elifLine = prev().line;
              const elifCond = parseExpression();
              const elifBody = parseBlock();
              branches.push({ cond: elifCond, body: elifBody, line: elifLine });
            }

            let elseBody = null;
            if (match('else')) {
              elseBody = parseBlock();
            }
            return { type: 'IfStmt', branches, elseBody, line, raw: rawText };
          }

          if (match('while')) {
            const cond = parseExpression();
            const body = parseBlock();
            return { type: 'WhileStmt', cond, body, line, raw: rawText };
          }

          if (match('for')) {
            const target = consume('NAME', 'expected loop variable name').value;
            consume('in', "expected 'in' keyword in for loop");
            const iter = parseExpression();
            const body = parseBlock();
            return { type: 'ForStmt', target, iter, body, line, raw: rawText };
          }

          if (match('def')) {
            const name = consume('NAME', 'expected function name').value;
            consume('(', "expected '(' after function name");
            const params = [];
            if (!check(')')) {
              do {
                params.push(consume('NAME', 'expected parameter name').value);
              } while (match(','));
            }
            consume(')', "expected ')' after parameters");
            const body = parseBlock();
            return { type: 'DefStmt', name, params, body, line, raw: rawText };
          }

          if (match('return')) {
            let value = null;
            if (!check('NEWLINE') && !check('EOF') && !check('DEDENT')) {
              value = parseExpression();
            }
            match('NEWLINE');
            return { type: 'ReturnStmt', value, line, raw: rawText };
          }

          if (match('break')) {
            match('NEWLINE');
            return { type: 'BreakStmt', line, raw: rawText };
          }

          if (match('continue')) {
            match('NEWLINE');
            return { type: 'ContinueStmt', line, raw: rawText };
          }

          if (match('pass')) {
            match('NEWLINE');
            return { type: 'PassStmt', line, raw: rawText };
          }

          const expr = parseExpression();

          if (match('ASSIGN', 'AUGASSIGN')) {
            const op = prev().value;
            const value = parseExpression();
            match('NEWLINE');
            return { type: 'AssignStmt', target: expr, op, value, line, raw: rawText };
          }

          match('NEWLINE');
          return { type: 'ExprStmt', expr, line, raw: rawText };
        }

        function parseExpression() { return parseOr(); }

        function parseOr() {
          let expr = parseAnd();
          while (match('or')) {
            const op = prev().value;
            const right = parseAnd();
            expr = { type: 'BinaryExpr', left: expr, op, right, line: expr.line };
          }
          return expr;
        }

        function parseAnd() {
          let expr = parseNot();
          while (match('and')) {
            const op = prev().value;
            const right = parseNot();
            expr = { type: 'BinaryExpr', left: expr, op, right, line: expr.line };
          }
          return expr;
        }

        function parseNot() {
          if (match('not')) {
            const opLine = prev().line;
            const expr = parseNot();
            return { type: 'UnaryExpr', op: 'not', expr, line: opLine };
          }
          return parseComparison();
        }

        function parseComparison() {
          let expr = parseAddition();
          while (check('COMPARE') || check('in') || (check('not') && tokens[cur + 1] && tokens[cur + 1].type === 'in')) {
            let op;
            if (match('in')) {
              op = 'in';
            } else if (match('not')) {
              consume('in', "expected 'in' after 'not'");
              op = 'not in';
            } else {
              op = advance().value;
            }
            const right = parseAddition();
            expr = { type: 'CompareExpr', left: expr, op, right, line: expr.line };
          }
          return expr;
        }

        function parseAddition() {
          let expr = parseMultiplication();
          while (check('OP') && ['+', '-'].includes(peek().value)) {
            const op = advance().value;
            const right = parseMultiplication();
            expr = { type: 'BinaryExpr', left: expr, op, right, line: expr.line };
          }
          return expr;
        }

        function parseMultiplication() {
          let expr = parsePower();
          while (check('OP') && ['*', '/', '//', '%'].includes(peek().value)) {
            const op = advance().value;
            const right = parsePower();
            expr = { type: 'BinaryExpr', left: expr, op, right, line: expr.line };
          }
          return expr;
        }

        function parsePower() {
          let expr = parseUnary();
          if (check('OP') && peek().value === '**') {