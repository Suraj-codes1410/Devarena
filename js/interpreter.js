/* ==========================================================================
       MODULE 4: TREE-WALKING INTERPRETER & SNAPSHOT GENERATOR
       ========================================================================== */
    const Interpreter = (function() {
      function createValue(val, heap) {
        if (val === null) return { type: 'NoneType', value: null, display: 'None' };
        if (typeof val === 'boolean') return { type: 'bool', value: val, display: val ? 'True' : 'False' };
        if (typeof val === 'number') {
          return { type: Number.isInteger(val) ? 'int' : 'float', value: val, display: String(val) };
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
          args: { ...frame.args },
          locals: cloneScope(frame.locals)
        }));
      }

      function interpret(code, inputCallback) {
        const tokens = Lexer.tokenize(code);
        const ast = Parser.parse(tokens, code);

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