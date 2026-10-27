const path = require('path');
const ROOT = path.resolve(__dirname, '..');
require(path.join(ROOT, 'js/lexer.js'));
require(path.join(ROOT, 'js/parser.js'));
require(path.join(ROOT, 'js/interpreter.js'));
const { RealPythonEngine } = require(path.join(ROOT, 'js/engine-real-python.js'));
const { spawnSync } = require('child_process');

function runTracer(code) {
  const pyOut = spawnSync('python3', ['-c', `
import json, sys
from tracer import run_code
code = sys.stdin.read()
snaps = run_code(code)
print(json.dumps(snaps))
`], { input: code, cwd: ROOT, maxBuffer: 10 * 1024 * 1024 });
  if (pyOut.status !== 0) {
    console.error('Python error:', pyOut.stderr.toString());
  }
  return JSON.parse(pyOut.stdout.toString());
}

const testCases = [
  {
    name: '1. Single-line if return (taken)',
    code: `def fact(n):\n    if n <= 1: return 1\n    return n * fact(n - 1)\n\nres = fact(2)\n`
  },
  {
    name: '2a. Single-line if print (taken)',
    code: `x = 5\nif x > 0: print("pos")\n`
  },
  {
    name: '2b. Single-line if print (not taken)',
    code: `x = -5\nif x > 0: print("pos")\ny = 10\n`
  },
  {
    name: '3. Single-line for loop',
    code: `for i in range(3): print(i)\n`
  },
  {
    name: '4. Single-line while loop',
    code: `n = 3\nwhile n: n -= 1\n`
  },
  {
    name: '5. Semicolon statements (a = 1; b = 2)',
    code: `a = 1; b = 2\nc = a + b\n`
  },
  {
    name: '6. Ternary expression',
    code: `cond = True\nx = 10 if cond else 20\ncond2 = False\ny = 10 if cond2 else 20\n`
  },
  {
    name: '7. Calls with default args',
    code: `def greet(name, msg="Hello"):\n    res = msg + " " + name\n    return res\n\na = greet("Alice")\nb = greet("Bob", "Hi")\n`
  },
  {
    name: '8. Recursive fib (return fib(n-1) + fib(n-2))',
    code: `def fib(n):\n    if n <= 1: return n\n    return fib(n - 1) + fib(n - 2)\n\nres = fib(3)\n`
  }
];

console.log('================================================================');
console.log('ITEM 2: STATEMENTS SHARING A LINE PARITY & EVALUATION');
console.log('================================================================\n');

for (const tc of testCases) {
  console.log(`\n------------------------------------------------------------`);
  console.log(`TEST: ${tc.name}`);
  console.log(`Code:\n${tc.code.trim()}`);
  console.log(`------------------------------------------------------------`);

  let jsSnaps = [];
  let jsErr = null;
  try {
    const jsRes = Interpreter.interpret(tc.code);
    jsSnaps = jsRes.snapshots;
  } catch (e) {
    jsErr = e.message;
  }

  let pySnaps = [];
  let pyErr = null;
  try {
    const pyRaw = runTracer(tc.code);
    pySnaps = pyRaw.map(s => RealPythonEngine.adaptSnapshot(s));
  } catch (e) {
    pyErr = e.message;
  }

  if (jsErr || pyErr) {
    console.log(`JS Error: ${jsErr}`);
    console.log(`Py Error: ${pyErr}`);
    continue;
  }

  console.log(`Steps: JS=${jsSnaps.length}, Py=${pySnaps.length}`);
  const maxLen = Math.max(jsSnaps.length, pySnaps.length);
  let seqMatch = (jsSnaps.length === pySnaps.length);

  console.log(`\nStep | JS (line, event, cond, changed, out) | Py (line, event, cond, changed, out)`);
  console.log(`-----+------------------------------------+------------------------------------`);
  for (let i = 0; i < maxLen; i++) {
    const js = jsSnaps[i];
    const py = pySnaps[i];

    const jsStr = js ? `L${js.line} ${js.event} cond=${js.condition ? js.condition.result : '-'} chg=${JSON.stringify(js.changed)} out=${(js.output||[]).length}` : 'NONE';
    const pyStr = py ? `L${py.line} ${py.event} cond=${py.condition ? py.condition.result : '-'} chg=${JSON.stringify(py.changed)} out=${(py.output||[]).length}` : 'NONE';

    const matchMark = (js && py && js.line === py.line && js.event === py.event) ? ' ' : '!';
    if (matchMark === '!') seqMatch = false;

    console.log(`${String(i+1).padStart(4)} | ${jsStr.padEnd(34)} | ${pyStr.padEnd(34)} ${matchMark}`);
  }

  console.log(`Sequence Match: ${seqMatch ? 'EXACT (100%)' : 'MISMATCH'}`);
}
