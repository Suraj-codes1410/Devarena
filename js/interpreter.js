/* ==========================================================================
       MODULE 4: TREE-WALKING INTERPRETER & SNAPSHOT GENERATOR
       ========================================================================== */
    const Interpreter = (function() {
      const EngineLimitationClass = typeof EngineLimitation !== 'undefined'
        ? EngineLimitation
        : (typeof global !== 'undefined' && global.EngineLimitation ? global.EngineLimitation : (typeof window !== 'undefined' && window.EngineLimitation ? window.EngineLimitation : Error));

      function createValue(val, heap, explicitType = null) {
        if (val === null) return { type: 'NoneType', value: null, display: 'None' };
        if (typeof val === 'boolean') return { type: 'bool', value: val, display: val ? 'True' : 'False' };
        if (typeof val === 'number') {
          const isFloat = !Number.isInteger(val) || explicitType === 'float';
          if (isFloat) {
            const displayStr = Number.isInteger(val) ? val.toFixed(1) : String(val);
            return { type: 'float', value: val, display: displayStr };
          }
          return { type: 'int', value: val, display: String(val) };
        }
        if (typeof val === 'string') return { type: 'str', value: val, display: `'${val}'` };
        if (Array.isArray(val)) {
          const id = heap.nextId++;
          heap.objects[id] = val;
          return {
            type: 'list',
            value: [...val],
            id: id,
            display: `[${val.map(x => x && x.display !== undefined ? x.display : String(x)).join(', ')}]`
          };
        }
        if (typeof val === 'function' || val._isFunction) {
          return { type: 'function', value: `<function ${val.name}>`, display: `<function ${val.name}>` };
        }
        return { type: typeof val, value: val, display: String(val) };
      }

      function cloneScope(scope) {
        const copy = {};
        for (const k in scope) {
          const v = scope[k];
          copy[k] = { ...v, value: Array.isArray(v.value) ? [...v.value] : v.value };
        }
        return copy;
      }

      function cloneCallStack(stack) {
        return stack.map(frame => ({
          fn: frame.fn,
          args: cloneScope(frame.args),
          locals: cloneScope(frame.locals)
        }));
      }

      function interpret(code, inputCallback) {
        const tokens = Lexer.tokenize(code);
        const ast = Parser.parse(tokens, code);
        const codeLines = (code || '').split('\n');

        const snapshots = [];
        let stepCount = 0;
        const MAX_STEPS = 2000;
        const MAX_OUTPUT = 200;
        const MAX_RECURSION = 50;

        const globals = {};
        const functions = {};
        const callStack = [];
        const output = [];
        let stdoutBuffer = '';
        const heap = { nextId: 101, objects: {} };
        let safetyHalt = false;
        let loopDepth = 0;

        function currentLocals() {
          if (callStack.length === 0) return globals;
          return callStack[callStack.length - 1].locals;
        }

        function recordSnapshot(stmt, event, details = {}) {
          if (stepCount >= MAX_STEPS) {
            if (!safetyHalt) {
              safetyHalt = true;
              snapshots.push({
                step: ++stepCount,
                line: stmt.line || 1,
                stmt: stmt.raw || '',
                event: 'error',
                vars: cloneScope(currentLocals()),
                globals: cloneScope(globals),
                callStack: cloneCallStack(callStack),
                changed: [],
                output: [...output],
                condition: null,
                iteration: details.iteration || null,
                story: 'Your program ran too long (possible infinite loop). Showing the first 2000 steps.',
                explanation: 'Safety Limit Exceeded: Stopped after 2000 execution steps.',
                bytecode: [{ offset: stepCount * 2, op: 'HALT', arg: 'MAX_STEPS', desc: 'Execution safety threshold reached' }],
                evalStack: []
              });
            }
            const err = new Error('Safety limit reached: 2000 steps');
            err.isSafetyHalt = true;
            throw err;
          }

          stepCount++;
          const snap = {
            step: stepCount,
            line: stmt.line || (details.line || 1),
            stmt: stmt.raw || (details.stmt || ''),
            event: event,
            vars: cloneScope(currentLocals()),
            globals: cloneScope(globals),
            callStack: cloneCallStack(callStack),
            changed: details.changed || [],
            output: [...output],
            condition: details.condition || null,
            iteration: details.iteration !== undefined ? details.iteration : null,
            story: details.story || '',
            explanation: details.explanation || '',
            bytecode: details.bytecode || [{ offset: stepCount * 2, op: 'NOP', arg: '', desc: 'Statement step' }],
            evalStack: details.evalStack || []
          };
          snapshots.push(snap);
        }

        function executeBuiltin(name, args, kwargs, line) {
          if (name === 'print') {
            const sep = kwargs && kwargs.sep && kwargs.sep.value !== undefined ? String(kwargs.sep.value) : ' ';
            const end = kwargs && kwargs.end && kwargs.end.value !== undefined ? String(kwargs.end.value) : '\n';
            const textParts = (args || []).map(a => a && a.value !== undefined ? (typeof a.value === 'string' ? a.value : a.display) : String(a));
            const text = textParts.join(sep);
            stdoutBuffer += (text + end);

            const rawLines = stdoutBuffer.endsWith('\n') 
              ? stdoutBuffer.slice(0, -1).split('\n') 
              : stdoutBuffer.split('\n');
            output.length = 0;
            output.push(...rawLines.slice(0, MAX_OUTPUT));

            return createValue(null, heap);
          }
          if (name === 'len') {
            if (!args[0]) throw new Error(`Line ${line}: TypeError: len() takes exactly one argument (0 given)`);
            const target = args[0];
            if (target.type === 'str') return createValue(target.value.length, heap);
            if (target.type === 'list') {
              const list = heap.objects[target.id] || target.value;
              return createValue(list.length, heap);
            }
            throw new Error(`Line ${line}: TypeError: object of type '${target.type}' has no len()`);
          }
          if (name === 'range') {
            let start = 0, stop = 0, step = 1;
            if (args.length === 1) {
              stop = args[0].value;
            } else if (args.length >= 2) {
              start = args[0].value;
              stop = args[1].value;
              if (args.length >= 3) step = args[2].value;
            }
            if (step === 0) throw new Error(`Line ${line}: ValueError: range() arg 3 must not be zero`);
            const arr = [];
            if (step > 0) {
              for (let i = start; i < stop; i += step) arr.push(createValue(i, heap));
            } else {
              for (let i = start; i > stop; i += step) arr.push(createValue(i, heap));
            }
            return { type: 'range', value: arr, display: `range(${start}, ${stop}${step !== 1 ? ', ' + step : ''})` };
          }
          if (name === 'int') {
            const v = args[0] ? args[0].value : 0;
            const res = parseInt(v, 10);
            if (isNaN(res)) {
              const err = new Error(`Line ${line}: ValueError: invalid literal for int(): '${v}'`);
              err.name = 'ValueError';
              err.line = line;
              throw err;
            }
            return createValue(res, heap);
          }
          if (name === 'float') {
            const v = args[0] ? args[0].value : 0.0;
            const res = parseFloat(v);
            if (isNaN(res)) {
              const err = new Error(`Line ${line}: ValueError: could not convert string to float: '${v}'`);
              err.name = 'ValueError';
              err.line = line;
              throw err;
            }
            return createValue(res, heap);
          }
          if (name === 'str') {
            const v = args[0] ? (args[0].display || String(args[0].value)) : '';
            return createValue(v, heap);
          }
          if (name === 'input') {
            const promptText = args[0] ? String(args[0].value) : '';
            const userVal = inputCallback ? inputCallback(promptText) : '0';
            return createValue(userVal, heap);
          }
          if (name === 'abs') {
            if (!args[0]) throw new Error(`Line ${line}: TypeError: abs() takes exactly one argument (0 given)`);
            return createValue(Math.abs(Number(args[0].value)), heap);
          }
          if (name === 'min') {
            if (args.length === 0) throw new Error(`Line ${line}: TypeError: min() expected at least 1 argument`);
            let items = args;
            if (args.length === 1 && args[0].type === 'list') {
              items = heap.objects[args[0].id] || args[0].value;
            }
            if (items.length === 0) throw new Error(`Line ${line}: ValueError: min() arg is an empty sequence`);
            const minItem = items.reduce((m, cur) => cur.value < m.value ? cur : m);
            return createValue(minItem.value, heap);
          }
          if (name === 'max') {
            if (args.length === 0) throw new Error(`Line ${line}: TypeError: max() expected at least 1 argument`);
            let items = args;
            if (args.length === 1 && args[0].type === 'list') {
              items = heap.objects[args[0].id] || args[0].value;
            }
            if (items.length === 0) throw new Error(`Line ${line}: ValueError: max() arg is an empty sequence`);
            const maxItem = items.reduce((m, cur) => cur.value > m.value ? cur : m);
            return createValue(maxItem.value, heap);
          }
          if (name === 'sum') {
            if (!args[0] || args[0].type !== 'list') throw new Error(`Line ${line}: TypeError: sum() expected a list of numbers`);
            const items = heap.objects[args[0].id] || args[0].value;
            const total = items.reduce((acc, cur) => acc + Number(cur.value), 0);
            return createValue(total, heap);
          }
          if (name === 'round') {
            if (!args[0]) throw new Error(`Line ${line}: TypeError: round() takes at least 1 argument`);
            const val = Number(args[0].value);
            const digits = args[1] !== undefined ? Number(args[1].value) : null;
            if (digits === null) {
              const isNeg = val < 0;
              const abs = Math.abs(val);
              const floor = Math.floor(abs);
              const diff = abs - floor;
              let r;
              if (diff < 0.5) r = floor;
              else if (diff > 0.5) r = floor + 1;
              else r = (floor % 2 === 0) ? floor : floor + 1;
              return createValue(isNeg ? -r : r, heap, 'int');
            } else {
              const factor = Math.pow(10, digits);
              const isNeg = val < 0;
              const abs = Math.abs(val) * factor;
              const floor = Math.floor(abs);
              const diff = abs - floor;
              let r;
              if (diff < 0.5) r = floor;
              else if (diff > 0.5) r = floor + 1;
              else r = (floor % 2 === 0) ? floor : floor + 1;
              const res = (isNeg ? -r : r) / factor;
              return createValue(res, heap, digits === 0 ? 'float' : null);
            }
          }
          throw new Error(`Line ${line}: NameError: name '${name}' is not defined`);
        }

        function evalExpr(expr) {
          if (!expr) return createValue(null, heap);

          if (expr.type === 'LiteralExpr') {
            return createValue(expr.value, heap, expr.isFloat ? 'float' : null);
          }

          if (expr.type === 'FStringExpr') {
            const text = expr.rawText;
            const evaluated = text.replace(/\{([^{}]+)\}/g, (match, exprStr) => {
              const trimmed = exprStr.trim();
              const locals = currentLocals();
              if (locals[trimmed] !== undefined) {
                const v = locals[trimmed];
                return v.value !== undefined ? (typeof v.value === 'string' ? v.value : v.display) : String(v);
              }
              if (globals[trimmed] !== undefined) {
                const v = globals[trimmed];
                return v.value !== undefined ? (typeof v.value === 'string' ? v.value : v.display) : String(v);
              }
              return match;
            });
            return createValue(evaluated, heap);
          }

          if (expr.type === 'VariableExpr') {
            const locals = currentLocals();
            if (locals[expr.name] !== undefined) return locals[expr.name];
            if (globals[expr.name] !== undefined) return globals[expr.name];
            if (functions[expr.name] !== undefined) return functions[expr.name];
            const err = new Error(`Line ${expr.line}: NameError: name '${expr.name}' is not defined`);
            err.line = expr.line;
            err.name = 'NameError';
            throw err;
          }

          if (expr.type === 'ListExpr') {
            const evaluated = expr.elements.map(e => evalExpr(e));
            const id = heap.nextId++;
            heap.objects[id] = evaluated;
            return {
              type: 'list',
              value: evaluated,
              id: id,
              display: `[${evaluated.map(x => x.display).join(', ')}]`
            };
          }

          if (expr.type === 'UnaryExpr') {
            const v = evalExpr(expr.expr);
            const targetType = v.type === 'float' ? 'float' : null;
            if (expr.op === '-') return createValue(-v.value, heap, targetType);
            if (expr.op === '+') return createValue(+v.value, heap, targetType);
            if (expr.op === 'not') return createValue(!v.value, heap);
          }

          if (expr.type === 'BinaryExpr') {
            if (expr.op === 'and') {
              const l = evalExpr(expr.left);
              if (!l.value) return l;
              return evalExpr(expr.right);
            }
            if (expr.op === 'or') {
              const l = evalExpr(expr.left);
              if (l.value) return l;
              return evalExpr(expr.right);
            }

            const l = evalExpr(expr.left);
            const r = evalExpr(expr.right);
            const op = expr.op;

            if (op === '+' && (l.type === 'str' || r.type === 'str')) {
              if (l.type !== 'str' || r.type !== 'str') {
                throw new Error(`Line ${expr.line}: TypeError: can only concatenate str (not "${r.type}") to str`);
              }
              return createValue(l.value + r.value, heap);
            }

            if (op === '+' && l.type === 'list' && r.type === 'list') {
              const listA = heap.objects[l.id] || l.value;
              const listB = heap.objects[r.id] || r.value;
              const combined = [...listA, ...listB];
              const newId = heap.nextId++;
              heap.objects[newId] = combined;
              return { type: 'list', value: combined, id: newId, display: `[${combined.map(x => x.display).join(', ')}]` };
            }

            if (op === '*' && l.type === 'str' && (r.type === 'int' || typeof r.value === 'number')) {
              return createValue(l.value.repeat(Math.max(0, Math.floor(r.value))), heap);
            }
            if (op === '*' && (l.type === 'int' || typeof l.value === 'number') && r.type === 'str') {
              return createValue(r.value.repeat(Math.max(0, Math.floor(l.value))), heap);
            }

            if (['+', '-', '*', '/', '//', '%', '**'].includes(op)) {
              const a = Number(l.value);
              const b = Number(r.value);
              if (op === '/' || op === '//' || op === '%') {
                if (b === 0) {
                  const err = new Error(`Line ${expr.line}: ZeroDivisionError: division by zero`);
                  err.line = expr.line;
                  err.name = 'ZeroDivisionError';
                  throw err;
                }
              }
              if (op === '/') return createValue(a / b, heap, 'float');

              const hasFloat = l.type === 'float' || r.type === 'float';
              const resType = hasFloat ? 'float' : 'int';

              if (op === '+') return createValue(a + b, heap, resType);
              if (op === '-') return createValue(a - b, heap, resType);
              if (op === '*') return createValue(a * b, heap, resType);
              if (op === '//') return createValue(Math.floor(a / b), heap, hasFloat ? 'float' : 'int');
              if (op === '%') return createValue(a % b, heap, resType);
              if (op === '**') return createValue(Math.pow(a, b), heap, (hasFloat || b < 0) ? 'float' : 'int');
            }
          }

          if (expr.type === 'CompareExpr') {
            const l = evalExpr(expr.left);
            const r = evalExpr(expr.right);
            const op = expr.op;

            if (op === '==') return createValue(l.value === r.value, heap);
            if (op === '!=') return createValue(l.value !== r.value, heap);
            if (op === '<') return createValue(l.value < r.value, heap);
            if (op === '<=') return createValue(l.value <= r.value, heap);
            if (op === '>') return createValue(l.value > r.value, heap);
            if (op === '>=') return createValue(l.value >= r.value, heap);
            if (op === 'in') {
              if (r.type === 'list') {
                const list = heap.objects[r.id] || r.value;
                return createValue(list.some(item => item.value === l.value), heap);
              }
              if (r.type === 'dict') {
                const dictObj = heap.objects[r.id] || r.value;
                return createValue(dictObj[String(l.value)] !== undefined, heap);
              }
              if (r.type === 'str') {
                return createValue(r.value.includes(String(l.value)), heap);
              }
            }
            if (op === 'not in') {
              if (r.type === 'list') {
                const list = heap.objects[r.id] || r.value;
                return createValue(!list.some(item => item.value === l.value), heap);
              }
              if (r.type === 'dict') {
                const dictObj = heap.objects[r.id] || r.value;
                return createValue(dictObj[String(l.value)] === undefined, heap);
              }
              if (r.type === 'str') {
                return createValue(!r.value.includes(String(l.value)), heap);
              }
            }
          }

          if (expr.type === 'CallExpr') {
            const calleeName = expr.callee.name;
            const evaluatedArgs = (expr.args || []).map(a => evalExpr(a));
            const evaluatedKwargs = {};
            if (expr.kwargs) {
              for (const [k, v] of Object.entries(expr.kwargs)) {
                evaluatedKwargs[k] = evalExpr(v);
              }
            }

            if (['print', 'len', 'range', 'int', 'float', 'str', 'input', 'abs', 'min', 'max', 'sum', 'round'].includes(calleeName)) {
              return executeBuiltin(calleeName, evaluatedArgs, evaluatedKwargs, expr.line);
            }

            const fn = functions[calleeName];
            if (!fn) {
              throw new Error(`Line ${expr.line}: NameError: name '${calleeName}' is not defined`);
            }

            if (callStack.length >= MAX_RECURSION) {
              const err = new Error(`Line ${expr.line}: RecursionError: maximum recursion depth exceeded (${MAX_RECURSION})`);
              err.line = expr.line;
              err.name = 'RecursionError';
              throw err;
            }

            // Python argument validation before creating function frame (matching CPython call-site check)
            if (evaluatedArgs.length < fn.params.length) {
              const missingCount = fn.params.length - evaluatedArgs.length;
              const missingParams = fn.params.slice(evaluatedArgs.length);
              const err = new Error(`Line ${expr.line}: TypeError: ${calleeName}() missing ${missingCount} required positional argument${missingCount > 1 ? 's' : ''}: '${missingParams.join("', '")}'`);
              err.line = expr.line;
              err.name = 'TypeError';
              throw err;
            }
            if (evaluatedArgs.length > fn.params.length) {
              const err = new Error(`Line ${expr.line}: TypeError: ${calleeName}() takes ${fn.params.length} positional argument${fn.params.length === 1 ? '' : 's'} but ${evaluatedArgs.length} were given`);
              err.line = expr.line;
              err.name = 'TypeError';
              throw err;
            }

            const frameArgs = {};
            const frameLocals = {};
            fn.params.forEach((param, i) => {
              let val;
              if (evaluatedKwargs[param] !== undefined) {
                val = evaluatedKwargs[param];
              } else if (evaluatedArgs[i] !== undefined) {
                val = evaluatedArgs[i];
              } else {
                val = createValue(null, heap);
              }
              frameArgs[param] = val;
              frameLocals[param] = val;
            });

            const frame = { fn: calleeName, args: frameArgs, locals: frameLocals };
            callStack.push(frame);

            recordSnapshot(expr, 'call', {
              story: `A helper function '${calleeName}' was called with ${Object.entries(frameArgs).map(([k, v]) => `${k}=${v.display}`).join(', ')}.`,
              explanation: `Call frame created for ${calleeName}(). Parameters bound: ${Object.entries(frameArgs).map(([k, v]) => `${k}=${v.display}`).join(', ')}.`,
              changed: Object.keys(frameLocals),
              bytecode: [{ offset: stepCount * 2, op: 'CALL_FUNCTION', arg: calleeName, desc: `Spawn call frame for ${calleeName}` }]
            });

            let returnVal = createValue(null, heap);
            try {
              for (const s of fn.body) {
                const res = execStmt(s);
                if (res && res._isReturn) {
                  returnVal = res.val;
                  break;
                }
              }
            } finally {
              callStack.pop();
            }

            recordSnapshot(expr, 'return', {
              story: `The helper '${calleeName}' finished and returned ${returnVal.display}.`,
              explanation: `Call frame for ${calleeName}() popped off call stack. Returned ${returnVal.display}.`,
              bytecode: [{ offset: stepCount * 2, op: 'RETURN_VALUE', arg: returnVal.display, desc: `Pop frame and return ${returnVal.display}` }]
            });

            return returnVal;
          }

          if (expr.type === 'SubscriptExpr') {
            const target = evalExpr(expr.target);
            const idxVal = evalExpr(expr.index);
            const idx = idxVal.value;

            if (target.type === 'list') {
              const list = heap.objects[target.id] || target.value;
              const actualIdx = idx < 0 ? list.length + idx : idx;
              if (actualIdx < 0 || actualIdx >= list.length) {
                const err = new Error(`Line ${expr.line}: IndexError: list index out of range`);
                err.line = expr.line;
                err.name = 'IndexError';
                throw err;
              }
              return list[actualIdx];
            }
            if (target.type === 'str') {
              const s = target.value;
              const actualIdx = idx < 0 ? s.length + idx : idx;
              if (actualIdx < 0 || actualIdx >= s.length) {
                const err = new Error(`Line ${expr.line}: IndexError: string index out of range`);
                err.line = expr.line;
                err.name = 'IndexError';
                throw err;
              }
              return createValue(s[actualIdx], heap);
            }
            if (target.type === 'dict') {
              const dictObj = heap.objects[target.id] || target.value;
              const kStr = String(idxVal.value);
              if (dictObj[kStr] === undefined) {
                const err = new Error(`Line ${expr.line}: KeyError: ${JSON.stringify(kStr)}`);
                err.line = expr.line;
                err.name = 'KeyError';
                throw err;
              }
              return dictObj[kStr];
            }
          }

          if (expr.type === 'DictExpr') {
            const dictObj = {};
            expr.entries.forEach(e => {
              const k = evalExpr(e.key);
              const v = evalExpr(e.val);
              dictObj[String(k.value)] = v;
            });
            const newId = heap.nextId++;
            heap.objects[newId] = dictObj;
            const pairs = Object.entries(dictObj).map(([k, v]) => `${JSON.stringify(k)}: ${v.display}`).join(', ');
            return { type: 'dict', value: dictObj, id: newId, display: `{${pairs}}` };
          }

          if (expr.type === 'SliceExpr') {
            const target = evalExpr(expr.target);
            const startVal = expr.start ? evalExpr(expr.start).value : 0;
            let endVal;
            if (target.type === 'list') {
              const list = heap.objects[target.id] || target.value;
              endVal = expr.end ? evalExpr(expr.end).value : list.length;
              const sliced = list.slice(startVal, endVal);
              const newId = heap.nextId++;
              heap.objects[newId] = sliced;
              return { type: 'list', value: sliced, id: newId, display: `[${sliced.map(x => x.display).join(', ')}]` };
            } else if (target.type === 'str') {
              endVal = expr.end ? evalExpr(expr.end).value : target.value.length;
              const sliced = target.value.slice(startVal, endVal);
              return createValue(sliced, heap);
            }
          }

          if (expr.type === 'MethodCallExpr') {
            const target = evalExpr(expr.target);
            if (target.type === 'dict') {
              throw new EngineLimitationClass(`Line ${expr.line}: Instant Engine does not support dict.${expr.method}(). Please run with Real Python.`, `dict.${expr.method}`, expr.line);
            }
            if (target.type !== 'list') {
              throw new EngineLimitationClass(`Line ${expr.line}: Instant Engine does not support methods on '${target.type}'. Please run with Real Python.`, `${target.type}.${expr.method}`, expr.line);
            }
            const list = heap.objects[target.id] || target.value;

            if (expr.method === 'append') {
              const argVal = evalExpr(expr.args[0]);
              list.push(argVal);
              target.value = [...list];
              target.display = `[${list.map(x => x.display).join(', ')}]`;
              return createValue(null, heap);
            }
            if (expr.method === 'pop') {
              let idx = list.length - 1;
              if (expr.args && expr.args.length > 0) idx = Number(evalExpr(expr.args[0]).value);
              if (idx < 0) idx = list.length + idx;
              if (list.length === 0 || idx < 0 || idx >= list.length) throw new Error(`Line ${expr.line}: IndexError: pop from empty list or index out of range`);
              const popped = list.splice(idx, 1)[0];
              target.value = [...list];
              target.display = `[${list.map(x => x.display).join(', ')}]`;
              return popped;
            }
            if (expr.method === 'insert') {
              const idxVal = Number(evalExpr(expr.args[0]).value);
              const val = evalExpr(expr.args[1]);
              list.splice(idxVal, 0, val);
              target.value = [...list];
              target.display = `[${list.map(x => x.display).join(', ')}]`;
              return createValue(null, heap);
            }
            if (expr.method === 'remove') {
              const val = evalExpr(expr.args[0]).value;
              const idx = list.findIndex(item => item.value === val);
              if (idx === -1) throw new Error(`Line ${expr.line}: ValueError: list.remove(x): x not in list`);
              list.splice(idx, 1);
              target.value = [...list];
              target.display = `[${list.map(x => x.display).join(', ')}]`;
              return createValue(null, heap);
            }
            if (expr.method === 'reverse') {
              list.reverse();
              target.value = [...list];
              target.display = `[${list.map(x => x.display).join(', ')}]`;
              return createValue(null, heap);
            }
            if (expr.method === 'sort') {
              list.sort((a, b) => a.value < b.value ? -1 : (a.value > b.value ? 1 : 0));
              target.value = [...list];
              target.display = `[${list.map(x => x.display).join(', ')}]`;
              return createValue(null, heap);
            }
            if (expr.method === 'count') {
              const val = evalExpr(expr.args[0]).value;
              const cnt = list.filter(item => item.value === val).length;
              return createValue(cnt, heap);
            }
            if (expr.method === 'index') {
              const val = evalExpr(expr.args[0]).value;
              const idx = list.findIndex(item => item.value === val);
              if (idx === -1) throw new Error(`Line ${expr.line}: ValueError: '${val}' is not in list`);
              return createValue(idx, heap);
            }
            throw new EngineLimitationClass(`Line ${expr.line}: Instant Engine does not support list.${expr.method}(). Please run with Real Python.`, `list.${expr.method}`, expr.line);
          }

          return createValue(null, heap);
        }

        function execStmt(stmt) {
          if (stmt.type === 'DefStmt') {
            const fnObj = {
              _isFunction: true,
              name: stmt.name,
              params: stmt.params,
              body: stmt.body
            };
            functions[stmt.name] = fnObj;
            globals[stmt.name] = createValue(fnObj, heap);
            recordSnapshot(stmt, 'assign', {
              story: `The computer defined a blueprint for function '${stmt.name}' with parameters (${stmt.params.join(', ')}).`,
              explanation: `Function '${stmt.name}(${stmt.params.join(', ')})' registered in global symbol table.`,
              changed: [stmt.name],
              bytecode: [{ offset: stepCount * 2, op: 'MAKE_FUNCTION', arg: stmt.name, desc: `Bind function ${stmt.name}` }]
            });
            return;
          }

          if (stmt.type === 'ReturnStmt') {
            const val = stmt.value ? evalExpr(stmt.value) : createValue(null, heap);
            return { _isReturn: true, val };
          }

          if (stmt.type === 'BreakStmt') {
            recordSnapshot(stmt, 'branch', {
              story: `The computer encountered 'break' and immediately exited the loop.`,
              explanation: `Loop interrupted early by 'break' statement. Control jumps past loop block.`,
              bytecode: [{ offset: stepCount * 2, op: 'BREAK_LOOP', arg: '', desc: 'Unconditional break from loop' }]
            });
            return { _isBreak: true };
          }

          if (stmt.type === 'ContinueStmt') {
            recordSnapshot(stmt, 'loopIter', {
              story: `The computer encountered 'continue' and skipped to the next loop round.`,
              explanation: `Current iteration aborted by 'continue' statement. Control jumps to next cycle.`,
              bytecode: [{ offset: stepCount * 2, op: 'CONTINUE_LOOP', arg: '', desc: 'Skip to next iteration' }]
            });
            return { _isContinue: true };
          }

          if (stmt.type === 'PassStmt') {
            recordSnapshot(stmt, 'assign', {
              story: `The 'pass' statement was executed (placeholder doing nothing).`,
              explanation: `Python pass: null operation statement.`,
              bytecode: [{ offset: stepCount * 2, op: 'NOP', arg: '', desc: 'No operation' }]
            });
            return;
          }

          if (stmt.type === 'AssignStmt') {
            const op = stmt.op;

            if (stmt.target.type === 'SubscriptExpr') {
              const targetObj = evalExpr(stmt.target.target);
              const indexVal = evalExpr(stmt.target.index).value;
              const newVal = evalExpr(stmt.value);

              if (targetObj.type === 'dict') {
                const dictObj = heap.objects[targetObj.id] || targetObj.value;
                const kStr = String(indexVal);
                dictObj[kStr] = newVal;
                const pairs = Object.entries(dictObj).map(([k, v]) => `${JSON.stringify(k)}: ${v.display}`).join(', ');
                targetObj.display = `{${pairs}}`;
                const varName = stmt.target.target.name || 'dict';
                recordSnapshot(stmt, 'assign', {
                  story: `Dict key ${JSON.stringify(kStr)} in '${varName}' was updated to ${newVal.display}.`,
                  explanation: `Dictionary mutation: updated key ${JSON.stringify(kStr)} in '${varName}' to ${newVal.display}.`,
                  changed: [varName],
                  bytecode: [{ offset: stepCount * 2, op: 'STORE_SUBSCR', arg: `[${kStr}]`, desc: 'Store value in dict' }]
                });
                return;
              }

              if (targetObj.type !== 'list') throw new Error(`Line ${stmt.line}: TypeError: cannot index non-list`);
              const list = heap.objects[targetObj.id] || targetObj.value;
              const idx = indexVal < 0 ? list.length + indexVal : indexVal;
              if (idx < 0 || idx >= list.length) throw new Error(`Line ${stmt.line}: IndexError: list assignment index out of range`);

              const oldVal = list[idx].display;
              list[idx] = newVal;
              targetObj.value = [...list];
              targetObj.display = `[${list.map(x => x.display).join(', ')}]`;

              const varName = stmt.target.target.name || 'list';
              recordSnapshot(stmt, 'assign', {
                story: `Slot [${indexVal}] in '${varName}' was updated from ${oldVal} to ${newVal.display}.`,
                explanation: `List mutation: updated index [${indexVal}] in '${varName}' to ${newVal.display} (was ${oldVal}).`,
                changed: [varName],
                bytecode: [{ offset: stepCount * 2, op: 'STORE_SUBSCR', arg: `[${indexVal}]`, desc: 'Store value into list slot' }]
              });
              return;
            }

            const varName = stmt.target.name;
            const locals = currentLocals();
            const isReassign = locals[varName] !== undefined || globals[varName] !== undefined;
            const oldVal = locals[varName] ? locals[varName].display : (globals[varName] ? globals[varName].display : null);

            let finalVal;
            let exprStory = null;
            let currentVal = null;
            let rightVal = null;

            if (op === '=') {
              if (stmt.value.type === 'BinaryExpr' && stmt.value.left.type === 'VariableExpr' && stmt.value.right.type === 'VariableExpr') {
                const aName = stmt.value.left.name;
                const bName = stmt.value.right.name;
                const valA = evalExpr(stmt.value.left);
                const valB = evalExpr(stmt.value.right);
                finalVal = evalExpr(stmt.value);
                exprStory = `It looked inside ${aName} (saw ${valA.display}) and ${bName} (saw ${valB.display}), computed ${valA.display} ${stmt.value.op} ${valB.display} = ${finalVal.display}, and stored it in ${varName}.`;
              } else {
                finalVal = evalExpr(stmt.value);
              }
            } else {
              currentVal = locals[varName] || globals[varName];
              if (!currentVal) throw new Error(`Line ${stmt.line}: NameError: name '${varName}' is not defined`);
              const arithOp = op.replace('=', '');
              rightVal = evalExpr(stmt.value);
              const fakeBinary = {
                type: 'BinaryExpr',
                left: { type: 'LiteralExpr', value: currentVal.value, isFloat: currentVal.type === 'float' },
                op: arithOp,
                right: { type: 'LiteralExpr', value: rightVal.value, isFloat: rightVal.type === 'float' },
                line: stmt.line
              };
              finalVal = evalExpr(fakeBinary);
            }

            locals[varName] = finalVal;

            let story;
            let exp;
            if (exprStory) {
              story = exprStory;
              exp = `Assignment: evaluated ${finalVal.display}; stored in '${varName}'.`;
            } else if (op !== '=') {
              const arithOp = op.replace('=', '');
              story = `Updated '${varName}': computed ${currentVal.display} ${arithOp} ${rightVal.display} = ${finalVal.display}; stored in '${varName}'.`;
              exp = `Augmented assignment: evaluated ${varName} ${op} ${rightVal.display} -> ${finalVal.display}.`;
            } else if (!isReassign) {
              story = `The computer found an empty spot in memory, labeled it '${varName}', and placed ${finalVal.display} inside.`;
              exp = `Variable '${varName}' (${finalVal.type}) assigned value ${finalVal.display}.`;
            } else {
              story = `The box '${varName}' previously had ${oldVal}; now it holds ${finalVal.display}.`;
              exp = `Variable '${varName}' updated to ${finalVal.type} value ${finalVal.display} (was ${oldVal}).`;
            }

            recordSnapshot(stmt, 'assign', {
              story: story,
              explanation: exp,
              changed: [varName],
              bytecode: [
                { offset: stepCount * 2, op: 'LOAD_CONST', arg: finalVal.display, desc: 'Push value to stack' },
                { offset: stepCount * 2 + 2, op: 'STORE_NAME', arg: varName, desc: `Store in ${varName}` }
              ],
              evalStack: [finalVal.display]
            });
            return;
          }

          if (stmt.type === 'ExprStmt') {
            if (stmt.expr.type === 'MethodCallExpr' && stmt.expr.method === 'append') {
              const varName = stmt.expr.target.name;
              const argVal = evalExpr(stmt.expr.args[0]);
              const targetObj = evalExpr(stmt.expr.target);
              const list = heap.objects[targetObj.id] || targetObj.value;
              list.push(argVal);
              targetObj.value = [...list];
              targetObj.display = `[${list.map(x => x.display).join(', ')}]`;

              recordSnapshot(stmt, 'assign', {
                story: `Appended ${argVal.display} to the end of list '${varName}'. It now holds ${targetObj.display}.`,
                explanation: `List mutation: appended ${argVal.display} to end of '${varName}' in-place. Result: ${targetObj.display}.`,
                changed: [varName],
                bytecode: [{ offset: stepCount * 2, op: 'CALL_METHOD', arg: 'append', desc: 'Append element to list' }]
              });
              return;
            }

            if (stmt.expr.type === 'MethodCallExpr' && stmt.expr.method === 'pop') {
              const varName = stmt.expr.target.name;
              const targetObj = evalExpr(stmt.expr.target);
              const list = heap.objects[targetObj.id] || targetObj.value;
              let idx = list.length - 1;
              if (stmt.expr.args && stmt.expr.args.length > 0) idx = Number(evalExpr(stmt.expr.args[0]).value);
              if (idx < 0) idx = list.length + idx;
              if (list.length === 0 || idx < 0 || idx >= list.length) throw new Error(`Line ${stmt.line}: IndexError: pop from empty list or index out of range`);
              const popped = list.splice(idx, 1)[0];
              targetObj.value = [...list];
              targetObj.display = `[${list.map(x => x.display).join(', ')}]`;

              recordSnapshot(stmt, 'assign', {
                story: `Popped ${popped.display} (at index ${idx}) from '${varName}'. It now holds ${targetObj.display}.`,
                explanation: `List mutation: popped element ${popped.display} (at index ${idx}) from '${varName}'. Result: ${targetObj.display}.`,
                changed: [varName],
                bytecode: [{ offset: stepCount * 2, op: 'CALL_METHOD', arg: 'pop', desc: 'Pop element from list' }]
              });
              return;
            }

            if (stmt.expr.type === 'CallExpr' && stmt.expr.callee.name === 'print') {
              const evaluatedArgs = (stmt.expr.args || []).map(a => evalExpr(a));
              const evaluatedKwargs = {};
              if (stmt.expr.kwargs) {
                for (const [k, v] of Object.entries(stmt.expr.kwargs)) {
                  evaluatedKwargs[k] = evalExpr(v);
                }
              }
              const sep = evaluatedKwargs.sep && evaluatedKwargs.sep.value !== undefined ? String(evaluatedKwargs.sep.value) : ' ';
              const end = evaluatedKwargs.end && evaluatedKwargs.end.value !== undefined ? String(evaluatedKwargs.end.value) : '\n';
              const textParts = evaluatedArgs.map(a => a && a.value !== undefined ? (typeof a.value === 'string' ? a.value : a.display) : String(a));
              const text = textParts.join(sep);

              stdoutBuffer += (text + end);
              const rawLines = stdoutBuffer.endsWith('\n') 
                ? stdoutBuffer.slice(0, -1).split('\n') 
                : stdoutBuffer.split('\n');
              output.length = 0;
              output.push(...rawLines.slice(0, MAX_OUTPUT));

              let storyText;
              let expText;
              if (textParts.length === 0) {
                storyText = `The computer printed a newline, moving to the next row on screen.`;
                expText = `Standard output: printed newline character.`;
              } else if (evaluatedKwargs.end && evaluatedKwargs.end.value !== '\n') {
                storyText = `The computer printed: ${text} (staying on same line with end=${evaluatedKwargs.end.display}).`;
                expText = `Standard output: printed ${JSON.stringify(text)} (end=${JSON.stringify(end)}).`;
              } else {
                storyText = `The computer displayed: ${text.replace(/\n/g, '\\n')}`;
                expText = `Standard output: printed ${JSON.stringify(text)} to terminal.`;
              }

              recordSnapshot(stmt, 'print', {
                story: storyText,
                explanation: expText,
                bytecode: [
                  { offset: stepCount * 2, op: 'LOAD_GLOBAL', arg: 'print', desc: 'Load built-in print' },
                  { offset: stepCount * 2 + 2, op: 'CALL_FUNCTION', arg: text || '\\n', desc: 'Invoke stdout' }
                ]
              });
              return;
            }

            evalExpr(stmt.expr);
            return;
          }

          if (stmt.type === 'TryStmt') {
            recordSnapshot(stmt, 'step', {
              story: 'The program entered a try block to safely execute code that might raise an error.',
              explanation: 'Entering try block. If an error occurs, execution jumps to matching except block.',
              bytecode: [{ offset: stepCount * 2, op: 'SETUP_FINALLY', arg: '', desc: 'Setup exception handling frame' }]
            });

            let caughtErr = null;
            let res = null;
            try {
              for (const s of stmt.tryBlock) {
                res = execStmt(s);
                if (res && (res._isReturn || res._isBreak || res._isContinue)) break;
              }
            } catch (err) {
              if (err.isSafetyHalt) throw err;
              caughtErr = err;
            }

            if (caughtErr) {
              let matchedHandler = null;
              const errName = caughtErr.name || (caughtErr.message.match(/([A-Za-z]+Error)/) ? caughtErr.message.match(/([A-Za-z]+Error)/)[1] : 'Error');
              for (const h of stmt.handlers) {
                if (!h.excType || h.excType === errName || caughtErr.message.includes(h.excType)) {
                  matchedHandler = h;
                  break;
                }
              }

              if (matchedHandler) {
                if (matchedHandler.asName) {
                  globals[matchedHandler.asName] = createValue(caughtErr.message, heap);
                }
                recordSnapshot({ line: matchedHandler.line, raw: 'except ' + (matchedHandler.excType || '') + ':' }, 'branch', {
                  story: 'Caught ' + errName + ': execution safely jumps to the matching except handler.',
                  explanation: 'Exception signal ' + errName + ' caught. Execution diverted to handler on line ' + matchedHandler.line + '.',
                  bytecode: [{ offset: stepCount * 2, op: 'POP_EXCEPT', arg: errName, desc: 'Handle caught exception' }]
                });

                for (const s of matchedHandler.body) {
                  res = execStmt(s);
                  if (res && (res._isReturn || res._isBreak || res._isContinue)) break;
                }
              } else {
                throw caughtErr;
              }
            } else if (!res || (!res._isReturn && !res._isBreak && !res._isContinue)) {
              if (stmt.elseBody) {
                for (const s of stmt.elseBody) {
                  res = execStmt(s);
                  if (res && (res._isReturn || res._isBreak || res._isContinue)) break;
                }
              }
            }

            if (stmt.finallyBody) {
              for (const s of stmt.finallyBody) {
                const finRes = execStmt(s);
                if (finRes && (finRes._isReturn || finRes._isBreak || finRes._isContinue)) res = finRes;
              }
            }

            return res;
          }

          if (stmt.type === 'IfStmt') {
            let taken = false;
            for (let i = 0; i < stmt.branches.length; i++) {
              const branch = stmt.branches[i];
              const condVal = evalExpr(branch.cond);
              const isTrue = Boolean(condVal.value);

              const rawCondLine = (codeLines[branch.line - 1] || '').trim().replace(/:$/, '');
              const condExprClean = rawCondLine.replace(/^(if|elif)\s+/, '').trim() || 'condition';

              recordSnapshot({ line: branch.line, raw: branch.line === stmt.line ? stmt.raw.split(':')[0] : `elif ${condExprClean}:` }, 'branch', {
                condition: { expr: condExprClean, result: isTrue },
                story: `Condition '${condExprClean}': evaluated to ${isTrue ? 'True' : 'False'}. ${isTrue ? 'Entering block.' : 'Condition failed; skipping branch.'}`,
                explanation: `Branch test: (${condExprClean}) -> ${isTrue ? 'True' : 'False'}. ${isTrue ? 'Executing branch block.' : 'Condition failed, skipping branch.'}`,
                bytecode: [{ offset: stepCount * 2, op: 'POP_JUMP_IF_FALSE', arg: isTrue ? 'FALLTHROUGH' : 'NEXT_BRANCH', desc: 'Test conditional jump' }]
              });

              if (isTrue) {
                taken = true;
                for (const s of branch.body) {
                  const res = execStmt(s);
                  if (res && (res._isReturn || res._isBreak || res._isContinue)) return res;
                }
                break;
              }
            }

            if (!taken && stmt.elseBody) {
              recordSnapshot({ line: stmt.elseBody[0] ? stmt.elseBody[0].line - 1 : stmt.line, raw: 'else:' }, 'branch', {
                story: `None of the prior conditions were True; execution falls into the default 'else' block.`,
                explanation: `Default 'else' branch selected: executing else block.`,
                bytecode: [{ offset: stepCount * 2, op: 'JUMP_FORWARD', arg: 'ELSE_BLOCK', desc: 'Jump into else body' }]
              });
              for (const s of stmt.elseBody) {
                const res = execStmt(s);
                if (res && (res._isReturn || res._isBreak || res._isContinue)) return res;
              }
            }
            return;
          }

          if (stmt.type === 'WhileStmt') {
            let iter = 1;
            while (true) {
              const condVal = evalExpr(stmt.cond);
              const isTrue = Boolean(condVal.value);
              const rawWhileLine = (codeLines[stmt.line - 1] || '').trim().replace(/:$/, '');
              const whileCondClean = rawWhileLine.replace(/^while\s+/, '').trim() || 'condition';

              recordSnapshot(stmt, 'branch', {
                condition: { expr: whileCondClean, result: isTrue },
                iteration: isTrue ? iter : null,
                story: isTrue ? `Round ${iter}: while condition '${whileCondClean}' is True, running loop body.` : `While condition '${whileCondClean}' became False, loop terminates.`,
                explanation: `While loop test: (${whileCondClean}) -> ${isTrue ? 'True (continuing iteration ' + iter + ')' : 'False (loop terminates)'}.`,
                bytecode: [{ offset: stepCount * 2, op: 'POP_JUMP_IF_FALSE', arg: isTrue ? 'LOOP_BODY' : 'EXIT_LOOP', desc: 'Evaluate loop condition' }]
              });

              if (!isTrue) break;

              let shouldBreak = false;
              for (const s of stmt.body) {
                const res = execStmt(s);
                if (res) {
                  if (res._isReturn) return res;
                  if (res._isBreak) { shouldBreak = true; break; }
                  if (res._isContinue) { break; }
                }
              }
              if (shouldBreak) break;
              iter++;
            }
            return;
          }

          if (stmt.type === 'ForStmt') {
            loopDepth++;
            const currentLoopLevel = loopDepth;
            const iterObj = evalExpr(stmt.iter);
            let items = [];
            if (iterObj.type === 'range') {
              items = iterObj.value;
            } else if (iterObj.type === 'list') {
              items = heap.objects[iterObj.id] || iterObj.value;
            } else if (iterObj.type === 'str') {
              items = iterObj.value.split('').map(c => createValue(c, heap));
            } else if (iterObj.type === 'dict') {
              const dictObj = heap.objects[iterObj.id] || iterObj.value;
              items = Object.keys(dictObj).map(k => createValue(k, heap));
            } else {
              throw new Error(`Line ${stmt.line}: TypeError: '${iterObj.type}' object is not iterable`);
            }

            const locals = currentLocals();
            let iterNum = 1;

            let brokeEarly = false;
            for (const item of items) {
              locals[stmt.target] = item;
              const loopPrefix = currentLoopLevel > 1 ? `Inner Loop (Level ${currentLoopLevel})` : `Outer Loop`;
              recordSnapshot(stmt, 'loopIter', {
                iteration: iterNum,
                changed: [stmt.target],
                story: `Round ${iterNum} [${loopPrefix}]: '${stmt.target}' is now set to ${item.display}.`,
                explanation: `${loopPrefix} iteration ${iterNum}: variable '${stmt.target}' assigned sequence value ${item.display}.`,
                bytecode: [{ offset: stepCount * 2, op: 'FOR_ITER', arg: item.display, desc: `Advance loop variable ${stmt.target}` }]
              });

              let shouldBreak = false;
              for (const s of stmt.body) {
                const res = execStmt(s);
                if (res) {
                  if (res._isReturn) {
                    loopDepth--;
                    return res;
                  }
                  if (res._isBreak) { shouldBreak = true; break; }
                  if (res._isContinue) { break; }
                }
              }
              if (shouldBreak) {
                brokeEarly = true;
                break;
              }
              iterNum++;
            }

            if (!brokeEarly) {
              const exitPrefix = currentLoopLevel > 1 ? `Inner loop (${stmt.target})` : `Loop (${stmt.target})`;
              recordSnapshot(stmt, 'loopIter', {
                story: `The ${exitPrefix} finished all ${items.length} rounds.`,
                explanation: `Loop (${stmt.target}) sequence exhausted (${items.length} items processed). Control exits loop.`,
                bytecode: [{ offset: stepCount * 2, op: 'EXIT_LOOP', arg: '', desc: 'Loop completed' }]
              });
            }
            loopDepth--;
            return;
          }
        }

        try {
          for (const s of ast.body) {
            execStmt(s);
          }
        } catch (e) {
          if (e.isEngineLimitation || e.name === 'EngineLimitation') {
            throw e;
          }
          if (!e.isSafetyHalt) {
            recordSnapshot({ line: e.line || 1, raw: '' }, 'error', {
              story: `⚠️ Runtime Error: ${e.message}`,
              explanation: `Execution stopped at runtime: ${e.name || 'Error'}.`,
              bytecode: [{ offset: stepCount * 2, op: 'RAISE_EXCEPTION', arg: e.name || 'Error', desc: e.message }]
            });
          }
        }

        return { snapshots, tokens, ast };
      }

      return { interpret };
    })();

if (typeof window !== 'undefined') {
  window.Interpreter = Interpreter;
}
if (typeof global !== 'undefined') {
  global.Interpreter = Interpreter;
}
