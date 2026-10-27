#!/usr/bin/env python3
"""
scripts/run_differential_fresh_20.py
Runs differential execution of 20 fresh, unseen programs across JS Engine and Pyodide Tracer.
These programs were NOT used during tracer rule design.
"""

import subprocess
import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from tracer import run_code

FRESH_PROGRAMS = [
    ("1. String Palindrome 2-Pointer", """s = "racecar"
left = 0
right = len(s) - 1
is_pal = True
while left < right:
    if s[left] != s[right]:
        is_pal = False
        break
    left += 1
    right -= 1
"""),

    ("2. Euclidean GCD", """a = 48
b = 18
while b != 0:
    rem = a % b
    a = b
    b = rem
gcd = a
"""),

    ("3. Matrix Transpose 2x3", """matrix = [
    [1, 2, 3],
    [4, 5, 6]
]
rows = len(matrix)
cols = len(matrix[0])
trans = []
for j in range(cols):
    new_row = []
    for i in range(rows):
        new_row.append(matrix[i][j])
    trans.append(new_row)
"""),

    ("4. Fibonacci Iterative", """n = 6
a = 0
b = 1
for _ in range(n):
    next_val = a + b
    a = b
    b = next_val
fib = a
"""),

    ("5. Sum of Digits", """num = 12345
total = 0
while num > 0:
    digit = num % 10
    total += digit
    num = num // 10
"""),

    ("6. Prime Check with Break", """n = 17
is_prime = True
for d in range(2, n):
    if n % d == 0:
        is_prime = False
        break
"""),

    ("7. In-Place List Reversal", """arr = [10, 20, 30, 40]
left = 0
right = len(arr) - 1
while left < right:
    temp = arr[left]
    arr[left] = arr[right]
    arr[right] = temp
    left += 1
    right -= 1
"""),

    ("8. Linear Search Frequency", """nums = [1, 3, 7, 3, 5, 3]
target = 3
count = 0
for x in nums:
    if x == target:
        count += 1
"""),

    ("9. Nested If Statements", """val = 24
category = "none"
if val > 0:
    if val % 2 == 0:
        category = "positive even"
    else:
        category = "positive odd"
"""),

    ("10. Prefix Sum Array", """arr = [2, 4, 6, 8]
prefix = []
curr = 0
for x in arr:
    curr += x
    prefix.append(curr)
"""),

    ("11. Single Pass Min-Max", """vals = [14, 3, 27, -5, 42]
min_v = vals[0]
max_v = vals[0]
for v in vals:
    if v < min_v:
        min_v = v
    if v > max_v:
        max_v = v
"""),

    ("12. Dict Char Frequency", """word = "banana"
counts = {}
for ch in word:
    if ch in counts:
        counts[ch] += 1
    else:
        counts[ch] = 1
"""),

    ("13. Rotate List Left by 1", """items = [1, 2, 3, 4]
n = len(items)
first = items[0]
for i in range(n - 1):
    items[i] = items[i + 1]
items[n - 1] = first
"""),

    ("14. Factorial While Loop", """n = 5
fact = 1
i = 1
while i <= n:
    fact *= i
    i += 1
"""),

    ("15. Chained Functions f(g(x))", """def square(x):
    return x * x

def double_val(y):
    return y * 2

res = double_val(square(4))
"""),

    ("16. Filter Evens into List", """numbers = [1, 2, 3, 4, 5, 6]
evens = []
for n in numbers:
    if n % 2 == 0:
        evens.append(n)
"""),

    ("17. Binary String to Decimal", """bin_str = "1101"
decimal = 0
for bit in bin_str:
    decimal = decimal * 2 + int(bit)
"""),

    ("18. Bubble Sort Swapped Flag", """arr = [5, 1, 4, 2]
n = len(arr)
for i in range(n):
    swapped = False
    for j in range(n - i - 1):
        if arr[j] > arr[j + 1]:
            temp = arr[j]
            arr[j] = arr[j + 1]
            arr[j + 1] = temp
            swapped = True
    if not swapped:
        break
"""),

    ("19. Function Calling Helper", """def add_one(x):
    return x + 1

def compute(n):
    val = add_one(n)
    return val * 3

ans = compute(4)
"""),

    ("20. Nested While Multi-Table", """i = 1
sum_table = 0
while i <= 2:
    j = 1
    while j <= 3:
        sum_table += (i * j)
        j += 1
    i += 1
""")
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
        steps: res.snapshots.map(s => ({ line: s.line, event: s.event, changed: s.changed }))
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
            "steps": [{"line": s["line"], "event": s["event"], "changed": s.get("changed", [])} for s in snaps]
        }
    except Exception as e:
        return {"ok": False, "error": str(e)}

def main():
    print(f"\n{'='*95}")
    print("DevArena Differential Execution on 20 FRESH, UNSEEN Programs")
    print(f"{'='*95}\n")

    results = []

    for name, code in FRESH_PROGRAMS:
        js_res = run_js(code)
        py_res = run_py(code)

        if not js_res["ok"]:
            results.append({
                "name": name,
                "js": "ERR",
                "py": len(py_res.get("steps", [])),
                "status": "JS Unsupported",
                "note": js_res.get("error", "")[:50]
            })
            continue

        js_steps = [(s["line"], s["event"]) for s in js_res["steps"]]
        py_steps = [(s["line"], s["event"]) for s in py_res["steps"]]

        seq_match = (js_steps == py_steps)
        status = "EXACT (100%)" if seq_match else f"DIFF (JS:{len(js_steps)} vs Py:{len(py_steps)})"
        note = "None (Exact Match)" if seq_match else "Sequence difference observed"

        results.append({
            "name": name,
            "js": len(js_steps),
            "py": len(py_steps),
            "status": status,
            "note": note
        })

    print(f"| {'Program Name':<32} | {'JS Steps':<9} | {'Py Steps':<9} | {'Parity Status':<16} | {'Notes':<30} |")
    print(f"|{'-'*34}|{'-'*11}|{'-'*11}|{'-'*18}|{'-'*32}|")

    exact_count = 0
    for r in results:
        if r["status"] == "EXACT (100%)":
            exact_count += 1
        print(f"| {r['name']:<32} | {str(r['js']):<9} | {str(r['py']):<9} | {r['status']:<16} | {r['note']:<30} |")

    print(f"\nSummary of Fresh 20 Unseen Programs:")
    print(f"- Exact Match: {exact_count} / {len(results)} ({exact_count / len(results) * 100:.1f}%)")
    print(f"- Differences: {len(results) - exact_count} / {len(results)}\n")

if __name__ == '__main__':
    main()
