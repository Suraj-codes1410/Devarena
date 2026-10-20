/* ==========================================================================
       MODULE 2: PYTHON LEXER WITH F-STRINGS & INDENTATION STACK
       ========================================================================== */
    const Lexer = (function() {
      const KEYWORDS = new Set([
        'and', 'or', 'not', 'if', 'elif', 'else', 'while', 'for', 'in',
        'def', 'return', 'break', 'continue', 'pass', 'True', 'False', 'None'
      ]);

      const UNSUPPORTED = new Set([
        'class', 'import', 'from', 'try', 'except', 'finally', 'raise',
        'with', 'as', 'lambda', 'yield', 'global', 'nonlocal', 'async',
        'await', 'assert', 'del'
      ]);

      function tokenize(source) {
        const tokens = [];
        const lines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
        const indentStack = [0];
        let parenDepth = 0;

        for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
          const lineNum = lineIdx + 1;
          const line = lines[lineIdx];

          const trimmed = line.trim();
          if (trimmed === '' || trimmed.startsWith('#')) {
            continue;
          }

          // Indentation handling
          if (parenDepth === 0) {
            let indent = 0;
            while (indent < line.length && (line[indent] === ' ' || line[indent] === '\t')) {
              indent += (line[indent] === '\t' ? 4 : 1);
            }

            const currentIndent = indentStack[indentStack.length - 1];
            if (indent > currentIndent) {
              indentStack.push(indent);
              tokens.push({ type: 'INDENT', value: indent, line: lineNum });
            } else if (indent < currentIndent) {
              while (indentStack.length > 1 && indentStack[indentStack.length - 1] > indent) {
                indentStack.pop();
                tokens.push({ type: 'DEDENT', value: indent, line: lineNum });
              }
              if (indentStack[indentStack.length - 1] !== indent) {
                const err = new Error(`Line ${lineNum}: IndentationError: unindent does not match outer indentation level`);
                err.line = lineNum;
                throw err;
              }
            }
          }

          let i = 0;
          while (i < line.length) {
            const ch = line[i];

            if (ch === ' ' || ch === '\t') {
              i++;
              continue;
            }

            if (ch === '#') {
              break;
            }

            // F-string or regular string literal
            let isFString = false;
            if ((ch === 'f' || ch === 'F') && (line[i + 1] === '"' || line[i + 1] === "'")) {
              isFString = true;
              i++;
            }

            if (line[i] === '"' || line[i] === "'") {
              const quote = line[i];
              let strVal = '';
              const startLine = lineNum;
              i++;
              let closed = false;
              while (i < line.length) {
                if (line[i] === '\\' && i + 1 < line.length) {
                  const nextCh = line[i + 1];
                  if (nextCh === 'n') strVal += '\n';
                  else if (nextCh === 't') strVal += '\t';
                  else if (nextCh === '\\') strVal += '\\';
                  else if (nextCh === quote) strVal += quote;
                  else strVal += '\\' + nextCh;
                  i += 2;
                } else if (line[i] === quote) {
                  closed = true;
                  i++;
                  break;
                } else {
                  strVal += line[i];
                  i++;
                }
              }
              if (!closed) {
                const err = new Error(`Line ${startLine}: SyntaxError: EOL while scanning string literal`);
                err.line = startLine;
                throw err;
              }
              tokens.push({
                type: isFString ? 'FSTRING' : 'STRING',
                value: strVal,
                raw: (isFString ? 'f' : '') + quote + strVal + quote,
                line: lineNum
              });
              continue;
            }

            // Numeric literals
            if (/\d/.test(ch)) {
              let numStr = '';
              let hasDot = false;
              while (i < line.length && (/\d/.test(line[i]) || (line[i] === '.' && !hasDot))) {
                if (line[i] === '.') hasDot = true;
                numStr += line[i];
                i++;
              }
              tokens.push({
                type: 'NUMBER',
                value: hasDot ? parseFloat(numStr) : parseInt(numStr, 10),
                raw: numStr,
                line: lineNum
              });
              continue;
            }

            // Identifiers / Keywords
            if (/[a-zA-Z_]/.test(ch)) {
              let ident = '';
              while (i < line.length && /[a-zA-Z0-9_]/.test(line[i])) {
                ident += line[i];
                i++;
              }
              if (UNSUPPORTED.has(ident)) {
                const err = new Error(`Line ${lineNum}: This tool doesn't support '${ident}' yet. Please use Class 11/12 basics (if/else, loops, functions, lists).`);
                err.line = lineNum;
                throw err;
              }
              if (KEYWORDS.has(ident)) {
                tokens.push({ type: ident, value: ident, line: lineNum });
              } else {
                tokens.push({ type: 'NAME', value: ident, line: lineNum });
              }
              continue;
            }

            // Two-character operators
        
// [WIP: f-string formatting to be added]
