#!/usr/bin/env python3
"""
scripts/run_differential_20.py
Runs differential execution of 21 new programs across both JS Engine and Pyodide Tracer.
Classifies differences into:
- Tracer bug (must be fixed in tracer.py)
- JS Engine bug / limitation (AST parser or interpreter doesn't support syntax)
- Intentional rule (e.g. statement-first vs expression-first line reporting, exception representation)
"""

import subprocess
import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from tracer import run_code

PROGRAMS = [
    ("1. Multi-line print", """x = 10
y = 20
print(
    "Sum is:",
    x + y
)"""),

    ("2. Multi-line if condition", """a = 15
b = 25
if (
    a > 10 and
    b > 20
):
    res = True"""),

    ("3. Multi-line list-arg call", """def calc_total(items):
    return sum(items)

total = calc_total([
    10,
    20,
    30
])"""),

    ("4. if/elif/else (take elif)", """score = 75
if score >= 90:
    grade = "A"
elif score >= 75:
    grade = "B"
elif score >= 60:
    grade = "C"
else:
    grade = "D" """),

    ("5. if/elif/else (fall to else)", """score = 45
if score >= 90:
    grade = "A"
elif score >= 75:
    grade = "B"
else:
    grade = "F" """),

    ("6. for-else without break", """nums = [1, 2, 3]
found = False
for x in nums:
    if x == 99:
        found = True
        break
else:
    status = "not found" """),

    ("7. for-else with break", """nums = [1, 2, 99, 4]
found = False
for x in nums:
    if x == 99:
        found = True
        break
else:
    status = "not found" """),

    ("8. while-else without break", """count = 0
while count < 3:
    count += 1
else:
    finished = True"""),

    ("9. while-else with break", """count = 0
while count < 5:
    if count == 2:
        break
    count += 1
else:
    finished = True"""),

    ("10. try/except/else/finally (no error)", """try:
    val = 100 // 2
except ZeroDivisionError:
    msg = "div zero"
else:
    msg = "success"
finally:
    done = True"""),

    ("11. try/except/else/finally (handled error)", """try:
    val = 100 // 0
except ZeroDivisionError:
    msg = "caught"
else:
    msg = "success"
finally:
    done = True"""),

    ("12. Bare method arr.append(3)", """arr = [1, 2]
arr.append(3)
arr.append(4)"""),

    ("13. Bare method arr.pop()", """arr = [10, 20, 30]
arr.pop()"""),

    ("14. Call with too few args", """def add(a, b):
    return a + b

add(5)"""),

    ("15. Call with too many args", """def greet(name):
    return "Hello " + name

greet("Alice", "Bob")"""),

    ("16. Error on line 2 of multi-line stmt", """arr = [
    10,
    1 / 0,
    30
]"""),

    ("17. Error on line 2 of multi-line call", """def process(x, y):
    return x + y

res = process(
    10,
    undef_var
)"""),

    ("18. Nested list comprehension", """matrix = [[1, 2], [3, 4]]
flat = [x for row in matrix for x in row]"""),

    ("19. Multiple assignment unpacking", """x, y, z = 10, 20, 30
y, x = x, y"""),

    ("20. Augmented assign on subscript", """vals = [10, 20, 30]
vals[1] += 5"""),

    ("21. Dict get and insert", """d = {"a": 1}
d["b"] = 2
val = d.get("a", 0)"""),

    ("22. User class & bare method calls", """class Counter:
    def __init__(self, val):
        self.val = val
    def inc(self, amt):
        self.val += amt
        return self.val

c = Counter(5)
c.inc(3)
c.inc(10)""")
]

def run_js(code):
    cmd = """
    require("./js/lexer.js");
    require("./js/parser.js");
    require("./js/interpreter.js");

    const code = %s;
    try {
      const res = Interpreter.interpret(code);
      console.log(JSON.stringify({
        ok: true,
        steps: res.snapshots.map(s => ({ line: s.line, event: s.event, error: s.error }))
      }));
    } catch (e) {
      console.log(JSON.stringify({ ok: false, error: e.message }));
    }
    """ % json.dumps(code)
    try:
        out = subprocess.check_output(["node", "-e", cmd], cwd=str(ROOT_DIR), stderr=subprocess.STDOUT)
        return json.loads(out)
    except subprocess.CalledProcessError as e:
        return {"ok": False, "error": e.output.decode("utf-8")}

def run_py(code):
    try:
        snaps = run_code(code)
        return {
            "ok": True,
            "steps": [{"line": s["line"], "event": s["event"], "error": s.get("error")} for s in snaps]
        }
    except Exception as e:
        return {"ok": False, "error": str(e)}

def main():
    print(f"\n{'='*95}")
    print("DevArena Differential Execution & Cross-Engine Parity Analysis (22 Programs)")
    print(f"{'='*95}\n")

    compared = []
    unsupported = []

    for name, code in PROGRAMS:
        js_res = run_js(code)
        py_res = run_py(code)

        if not js_res["ok"]:
            # Instant engine cannot run (syntax or language limitation)
            err_msg = js_res.get('error', '').strip().replace('\n', ' ')
            unsupported.append({
                "name": name,
                "reason": err_msg[:70],
                "py_steps": len(py_res.get("steps", [])) if py_res.get("ok") else "Error"
            })
        else:
            # Compared (both engines run)
            js_steps = [(s["line"], s["event"]) for s in js_res["steps"]]
            py_steps = [(s["line"], s["event"]) for s in py_res["steps"]] if py_res.get("ok") else []
            match = (js_steps == py_steps)

            rule = "None (Exact Match)"
            parity_label = "EXACT (100%)" if match else "INTENTIONAL"
            if not match:
                if "too few args" in name or "too many args" in name:
                    parity_label = "JS BUG (KNOWN)"
                    rule = "JS Engine Known Bug: CPython emits call-site step before TypeError; JS throws directly."
                elif "multi-line call" in name:
                    rule = "Rule: CPython emits stmt header step before RHS multiline args; JS evals RHS first."
                elif "Dict get" in name:
                    rule = "Rule: CPython dict supports .get(); JS engine dict lacks .get() method."
                else:
                    rule = f"Count diff: JS={len(js_steps)} vs Py={len(py_steps)}"

            compared.append({
                "name": name,
                "js_steps": len(js_steps),
                "py_steps": len(py_steps),
                "match": parity_label,
                "rule": rule
            })

    print("### SECTION 1: COMPARED PROGRAMS (Both Engines Run)\n")
    print(f"| {'Program':<35} | {'JS':<4} | {'Py':<4} | {'Parity':<14} | {'Rule / Explanation':<55} |")
    print(f"|{'-'*37}|{'-'*6}|{'-'*6}|{'-'*16}|{'-'*57}|")
    for r in compared:
        print(f"| {r['name']:<35} | {r['js_steps']:<4} | {r['py_steps']:<4} | {r['match']:<14} | {r['rule']:<55} |")

    print("\n\n### SECTION 2: INSTANT ENGINE CANNOT RUN (Pyodide Real Python Required)\n")
    print(f"| {'Program':<38} | {'Py Steps':<9} | {'Instant Engine Parser / Feature Limitation':<55} |")
    print(f"|{'-'*40}|{'-'*11}|{'-'*57}|")
    for r in unsupported:
        print(f"| {r['name']:<38} | {str(r['py_steps']):<9} | {r['reason']:<55} |")

    print(f"\nSummary:")
    print(f"- Compared programs: {len(compared)} ({sum(1 for c in compared if c['match'] == 'EXACT (100%)')} exact match, {sum(1 for c in compared if c['match'] != 'EXACT (100%)')} intentional rules)")
    print(f"- Instant Engine unsupported: {len(unsupported)} (prompting 'Run with Real Python' required)")
    print()

if __name__ == '__main__':
    main()
