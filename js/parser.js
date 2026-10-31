/* ==========================================================================
       MODULE 3: PYTHON AST PARSER
       ========================================================================== */
    const Parser = (function() {
      const EngineLimitationClass = typeof EngineLimitation !== 'undefined'
        ? EngineLimitation
        : (typeof global !== 'undefined' && global.EngineLimitation ? global.EngineLimitation : (typeof window !== 'undefined' && window.EngineLimitation ? window.EngineLimitation : Error));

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
          if (!check('NEWLINE') && !isAtEnd()) {
            throw new EngineLimitationClass(`Line ${peek().line}: Instant Engine does not support single-line compound statements. Please run with Real Python.`, 'single-line-statement', peek().line);
          }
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

          if (match('try')) {
            const tryLine = line;
            const tryBlock = parseBlock();
            const handlers = [];
            while (match('except')) {
              const excLine = prev().line;
              let excType = null;
              let asName = null;
              if (check('NAME')) {
                excType = advance().value;
                if (match('as')) {
                  asName = consume('NAME', "expected identifier after 'as'").value;
                }
              }
              const handlerBody = parseBlock();
              handlers.push({ excType, asName, body: handlerBody, line: excLine });
            }
            let elseBody = null;
            if (match('else')) {
              elseBody = parseBlock();
            }
            let finallyBody = null;
            if (match('finally')) {
              finallyBody = parseBlock();
            }
            return {
              type: 'TryStmt',
              tryBlock,
              handlers,
              elseBody,
              finallyBody,
              line: tryLine,
              raw: rawText
            };
          }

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
            if (check('else')) {
              throw new EngineLimitationClass(`Line ${peek().line}: Instant Engine does not support 'while...else'. Please run with Real Python.`, 'while-else', peek().line);
            }
            return { type: 'WhileStmt', cond, body, line, raw: rawText };
          }

          if (match('for')) {
            const target = consume('NAME', 'expected loop variable name').value;
            consume('in', "expected 'in' keyword in for loop");
            const iter = parseExpression();
            const body = parseBlock();
            if (check('else')) {
              throw new EngineLimitationClass(`Line ${peek().line}: Instant Engine does not support 'for...else'. Please run with Real Python.`, 'for-else', peek().line);
            }
            return { type: 'ForStmt', target, iter, body, line, raw: rawText };
          }

          if (match('def')) {
            const name = consume('NAME', 'expected function name').value;
            consume('(', "expected '(' after function name");
            const params = [];
            if (!check(')')) {
              do {
                const paramName = consume('NAME', 'expected parameter name').value;
                if (match('ASSIGN')) {
                  throw new EngineLimitationClass(`Line ${line}: Instant Engine does not support function default argument values. Please run with Real Python.`, 'default-args', line);
                }
                params.push(paramName);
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

          if (match(',')) {
            throw new EngineLimitationClass(`Line ${expr.line}: Instant Engine does not support tuple unpacking assignments. Please run with Real Python.`, 'tuple-unpacking', expr.line);
          }

          if (match('ASSIGN', 'AUGASSIGN')) {
            const op = prev().value;
            const value = parseExpression();
            match('NEWLINE');
            return { type: 'AssignStmt', target: expr, op, value, line, raw: rawText };
          }

          match('NEWLINE');
          return { type: 'ExprStmt', expr, line, raw: rawText };
        }

        function parseExpression() {
          let expr = parseOr();
          if (match('if')) {
            throw new EngineLimitationClass(`Line ${expr.line}: Instant Engine does not support ternary expressions ('x if cond else y'). Please run with Real Python.`, 'ternary', expr.line);
          }
          return expr;
        }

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
            const op = advance().value;
            const right = parsePower();
            expr = { type: 'BinaryExpr', left: expr, op, right, line: expr.line };
          }
          return expr;
        }

        function parseUnary() {
          if (check('OP') && ['+', '-'].includes(peek().value)) {
            const op = advance().value;
            const right = parseUnary();
            return { type: 'UnaryExpr', op, expr: right, line: right.line };
          }
          return parsePostfix();
        }

        function parsePostfix() {
          let expr = parsePrimary();
          while (true) {
            if (match('(')) {
              const args = [];
              const kwargs = {};
              if (!check(')')) {
                do {
                  if (check('NAME') && tokens[cur + 1] && tokens[cur + 1].type === 'ASSIGN') {
                    const kName = advance().value;
                    consume('ASSIGN', "expected '=' in keyword argument");
                    const kVal = parseExpression();
                    kwargs[kName] = kVal;
                  } else {
                    args.push(parseExpression());
                  }
                } while (match(','));
              }
              consume(')', "expected ')' after arguments");
              expr = { type: 'CallExpr', callee: expr, args, kwargs, line: expr.line };
            } else if (match('[')) {
              let isSlice = false;
              let start = null;
              let end = null;
              if (match(':')) {
                isSlice = true;
                if (match(':')) {
                  throw new EngineLimitationClass(`Line ${expr.line}: Instant Engine does not support step slicing ('[::step]'). Please run with Real Python.`, 'step-slicing', expr.line);
                }
                if (!check(']')) end = parseExpression();
                if (match(':')) {
                  throw new EngineLimitationClass(`Line ${expr.line}: Instant Engine does not support step slicing ('[:end:step]'). Please run with Real Python.`, 'step-slicing', expr.line);
                }
              } else {
                start = parseExpression();
                if (match(':')) {
                  isSlice = true;
                  if (!check(']')) end = parseExpression();
                  if (match(':')) {
                    throw new EngineLimitationClass(`Line ${expr.line}: Instant Engine does not support step slicing ('[start:end:step]'). Please run with Real Python.`, 'step-slicing', expr.line);
                  }
                }
              }
              consume(']', "expected ']' after index/slice");
              if (isSlice) {
                expr = { type: 'SliceExpr', target: expr, start, end, line: expr.line };
              } else {
                expr = { type: 'SubscriptExpr', target: expr, index: start, line: expr.line };
              }
            } else if (match('.')) {
              const method = consume('NAME', 'expected attribute/method name').value;
              if (match('(')) {
                const args = [];
                const kwargs = {};
                if (!check(')')) {
                  do {
                    if (check('NAME') && tokens[cur + 1] && tokens[cur + 1].type === 'ASSIGN') {
                      const kName = advance().value;
                      consume('ASSIGN', "expected '=' in keyword argument");
                      const kVal = parseExpression();
                      kwargs[kName] = kVal;
                    } else {
                      args.push(parseExpression());
                    }
                  } while (match(','));
                }
                consume(')', "expected ')' after method arguments");
                expr = { type: 'MethodCallExpr', target: expr, method, args, kwargs, line: expr.line };
              } else {
                expr = { type: 'MemberExpr', target: expr, property: method, line: expr.line };
              }
            } else {
              break;
            }
          }
          return expr;
        }

        function parsePrimary() {
          if (match('NUMBER')) {
            const p = prev();
            return { type: 'LiteralExpr', value: p.value, raw: p.raw, line: p.line, isFloat: Boolean(p.isFloat) };
          }
          if (match('STRING')) return { type: 'LiteralExpr', value: prev().value, raw: prev().raw, line: prev().line };
          if (match('FSTRING')) return { type: 'FStringExpr', rawText: prev().value, raw: prev().raw, line: prev().line };
          if (match('True')) return { type: 'LiteralExpr', value: true, raw: 'True', line: prev().line };
          if (match('False')) return { type: 'LiteralExpr', value: false, raw: 'False', line: prev().line };
          if (match('None')) return { type: 'LiteralExpr', value: null, raw: 'None', line: prev().line };
          if (match('NAME')) return { type: 'VariableExpr', name: prev().value, line: prev().line };

          if (match('[')) {
            const line = prev().line;
            const elements = [];
            if (!check(']')) {
              do {
                if (check(']')) break;
                elements.push(parseExpression());
                if (check('for')) {
                  throw new EngineLimitationClass(`Line ${peek().line}: Instant Engine does not support list comprehensions. Please run with Real Python.`, 'listcomp', peek().line);
                }
              } while (match(','));
            }
            consume(']', "expected ']' to close list");
            return { type: 'ListExpr', elements, line };
          }

          if (match('{')) {
            const line = prev().line;
            const entries = [];
            if (!check('}')) {
              do {
                if (check('}')) break;
                const key = parseExpression();
                consume(':', "expected ':' between dictionary key and value");
                const val = parseExpression();
                entries.push({ key, val });
              } while (match(','));
            }
            consume('}', "expected '}' to close dictionary");
            return { type: 'DictExpr', entries, line };
          }

          if (match('(')) {
            const expr = parseExpression();
            consume(')', "expected ')' to close grouped expression");
            return expr;
          }

          const p = peek();
          if (p.type === 'INDENT') {
            const err = new Error(`Line ${p.line || '?'}: IndentationError: unexpected indent (line starts with ${p.value} extra spaces). In Python, lines cannot have leading spaces unless they are inside an indented block.`);
            err.line = p.line;
            err.name = 'IndentationError';
            throw err;
          }
          if (p.type === 'DEDENT') {
            const err = new Error(`Line ${p.line || '?'}: IndentationError: unindent does not match any outer indentation level.`);
            err.line = p.line;
            err.name = 'IndentationError';
            throw err;
          }
          if (p.type === 'EOF') {
            const err = new Error(`Line ${p.line || '?'}: SyntaxError: unexpected end of program.`);
            err.line = p.line;
            err.name = 'SyntaxError';
            throw err;
          }
          const tokenDisplay = (p.type === 'NUMBER' || p.type === 'STRING' || p.type === 'NAME') ? p.value : (p.value !== undefined && p.type !== 'INDENT' && p.type !== 'DEDENT' ? p.value : p.type);
          const err = new Error(`Line ${p.line || '?'}: SyntaxError: unexpected token '${tokenDisplay}'`);
          err.line = p.line;
          err.name = 'SyntaxError';
          throw err;
        }

        return parseProgram();
      }

      return { parse };
    })();

if (typeof window !== 'undefined') {
  window.Parser = Parser;
}
if (typeof global !== 'undefined') {
  global.Parser = Parser;
}
