"""
DevArena Independent Oracle Invariant & Equivalence Test Suite
Verifies CPython tracer behavior independently of the JS engine:
(a) Final globals and stdout match a plain exec() baseline.
(b) Invariants on EVERY step:
    - depth == len(callStack)
    - valid line number (1 <= line <= total_lines)
    - no 'undefined' in any field
    - nothing left pending in frame_pending after DONE
    - unhandled exceptions produce terminal 'error' step matching baseline exception
"""

import sys
import os
import io
import json
import traceback

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from tracer import DevarenaTracer, serialize_scope, serialize_val

def run_plain_baseline(source_code, stdin_inputs=None):
    """Executes source code in a fresh plain namespace and captures stdout and globals."""
    stdout_capture = io.StringIO()
    old_stdout = sys.stdout
    user_globals = {"__name__": "__main__"}
    exc_type = None
    exc_obj = None

    sys.stdout = stdout_capture
    try:
        code_obj = compile(source_code, '<devarena>', 'exec')
        exec(code_obj, user_globals)
    except Exception as e:
        exc_type = type(e).__name__
        exc_obj = e
    finally:
        sys.stdout = old_stdout

    clean_globals = serialize_scope(user_globals)
    raw_stdout = stdout_capture.getvalue()
    stdout_lines = raw_stdout.splitlines() if raw_stdout else []

    return {
        "globals": clean_globals,
        "stdout": stdout_lines,
        "exc_type": exc_type,
        "exc_obj": exc_obj
    }

def run_tracer_oracle(source_code):
    """Runs tracer and asserts invariants on every snapshot."""
    tracer = DevarenaTracer()
    snaps = tracer.run(source_code, [])
    total_lines = len(source_code.splitlines())

    invariants = {
        "all_depths_valid": True,
        "all_lines_valid": True,
        "no_undefined": True,
        "no_pending_after_done": (len(tracer.frame_pending) == 0),
        "steps_count": len(snaps),
        "failures": []
    }

    for idx, s in enumerate(snaps):
        # 1. depth == len(callStack)
        stack_len = len(s.get("callStack") or [])
        depth = s.get("depth", 0)
        if depth != stack_len:
            invariants["all_depths_valid"] = False
            invariants["failures"].append(f"Step {idx+1}: depth={depth} != len(callStack)={stack_len}")

        # 2. valid line number
        line = s.get("line")
        if not (1 <= line <= max(1, total_lines)):
            invariants["all_lines_valid"] = False
            invariants["failures"].append(f"Step {idx+1}: line {line} out of range [1, {total_lines}]")

        # 3. no 'undefined' in any serialized value
        serialized_str = json.dumps(s)
        if '"undefined"' in serialized_str or 'undefined' in s.get("story", ""):
            invariants["no_undefined"] = False
            invariants["failures"].append(f"Step {idx+1}: snapshot contains 'undefined'")

    last_snap = snaps[-1] if snaps else {}
    tracer_stdout = last_snap.get("output", [])
    tracer_globals = last_snap.get("globals", {})
    if not tracer_globals and last_snap.get("depth", 0) == 0:
        tracer_globals = last_snap.get("vars", {})

    return {
        "snapshots": snaps,
        "invariants": invariants,
        "final_globals": tracer_globals,
        "final_stdout": tracer_stdout,
        "final_event": last_snap.get("event"),
        "final_error": last_snap.get("error")
    }

def verify_program(name, source_code):
    baseline = run_plain_baseline(source_code)
    oracle = run_tracer_oracle(source_code)

    errors = []

    # Invariants
    inv = oracle["invariants"]
    if not inv["all_depths_valid"] or not inv["all_lines_valid"] or not inv["no_undefined"] or not inv["no_pending_after_done"]:
        errors.extend(inv["failures"])
        if not inv["no_pending_after_done"]:
            errors.append("Pending steps left in tracer.frame_pending after DONE!")

    # Stdout match
    if oracle["final_stdout"] != baseline["stdout"]:
        errors.append(f"Stdout mismatch: baseline={baseline['stdout']}, tracer={oracle['final_stdout']}")

    # Globals match on non-error programs
    import re
    def norm_disp(d):
        return re.sub(r'#[0-9]+', '#OBJ', str(d)) if d else ''

    if baseline["exc_type"] is None:
        base_vars = {k: norm_disp(v.get('display')) for k, v in baseline["globals"].items() if not k.startswith('_')}
        tracer_vars = {k: norm_disp(v.get('display')) for k, v in oracle["final_globals"].items() if not k.startswith('_')}
        for k in base_vars:
            if k not in tracer_vars:
                errors.append(f"Missing global '{k}' in tracer output")
            elif base_vars[k] != tracer_vars[k]:
                errors.append(f"Global '{k}' value mismatch: baseline={base_vars[k]}, tracer={tracer_vars[k]}")
    else:
        # Expected error program
        if oracle["final_event"] != "error":
            errors.append(f"Expected error event for exception {baseline['exc_type']}, got {oracle['final_event']}")
        err_data = oracle["final_error"] or {}
        if err_data.get("type") != baseline["exc_type"]:
            errors.append(f"Error type mismatch: expected {baseline['exc_type']}, got {err_data.get('type')}")

    passed = (len(errors) == 0)
    return {
        "name": name,
        "passed": passed,
        "steps": inv["steps_count"],
        "errors": errors
    }


# ==============================================================================
# TEST CORPUS
# ==============================================================================

CORPUS = [
    # 1. OOP & Classes
    ("OOP: Student Class & Instantiation", '''class Student:
    def __init__(self, name, roll):
        self.name = name
        self.roll = roll
    def get_info(self):
        return self.name + " #" + str(self.roll)

s1 = Student("Rohan", 101)
info = s1.get_info()
print("Student:", info)
'''),

    # 2. Try / Except / Finally Handled
    ("Try/Except/Finally: Handled", '''log = []
try:
    log.append("try_start")
    val = 10 / 2
    log.append("try_success")
except ZeroDivisionError:
    log.append("caught_err")
finally:
    log.append("finally_done")

print("Log:", log)
'''),

    # 3. For-Else with Break and Non-Break
    ("For-Else: Prime Number Search", '''primes = []
for n in range(2, 8):
    for i in range(2, n):
        if n % i == 0:
            break
    else:
        primes.append(n)
print("Primes:", primes)
'''),

    # 4. While-Else Loop
    ("While-Else: Countdown with Exit", '''count = 3
seq = []
while count > 0:
    seq.append(count)
    count -= 1
else:
    seq.append(999)
print("Seq:", seq)
'''),

    # 5. Tuple Unpacking & Swapping
    ("Tuple Unpacking & Parallel Assign", '''a, b, c = 10, 20, 30
a, b = b, a
head, *tail = [1, 2, 3, 4, 5]
print("a:", a, "b:", b, "head:", head, "tail:", tail)
'''),

    # 6. Semicolon Multiple Statements
    ("Semicolon Statements: a=1; b=2", '''a = 1; b = 2; c = 3
total = a + b + c
print("Total:", total)
'''),

    # 7. Statements Sharing a Line
    ("Single-Line If Return", '''def check(x):
    if x <= 0: return -1
    return x * 2

r1 = check(-5)
r2 = check(10)
print("Results:", r1, r2)
'''),

    # 8. Single-Line If Print
    ("Single-Line If Print", '''x = 42
if x > 0: print("Positive number:", x)
'''),

    # 9. Ternary Expression
    ("Ternary If-Else Expression", '''score = 85
grade = "A" if score >= 80 else "B"
fail_score = 45
result = "Pass" if fail_score >= 50 else "Fail"
print("Grade:", grade, "Result:", result)
'''),

    # 10. Default Arguments
    ("Functions with Default Arguments", '''def power(base, exp=2):
    return base ** exp

sq = power(5)
cube = power(5, 3)
print("Square:", sq, "Cube:", cube)
'''),

    # 11. Recursive Fibonacci with Dual Calls
    ("Recursive Fibonacci fib(n-1) + fib(n-2)", '''def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

res = fib(4)
print("Fib(4):", res)
'''),

    # 12. CBSE Sample: String Reversal & Count
    ("CBSE String Vowel Count & Reversal", '''text = "COMPUTER"
vowels = "AEIOU"
count = 0
for ch in text:
    if ch in vowels:
        count += 1
rev = text[::-1]
print("Vowels:", count, "Reversed:", rev)
'''),

    # 13. CBSE Sample: List Frequency Dictionary
    ("CBSE List Element Frequency Dict", '''items = [10, 20, 10, 30, 20, 10]
freq = {}
for x in items:
    freq[x] = freq.get(x, 0) + 1
print("Freq:", freq)
'''),

    # 14. Erroring Program: ZeroDivisionError
    ("Error: ZeroDivisionError Halting", '''a = 10
b = 0
c = a / b
'''),

    # 15. Erroring Program: ValueError
    ("Error: ValueError Conversion", '''x = "not_a_number"
y = int(x)
'''),

    # 16. Erroring Program: IndexError
    ("Error: IndexError Out of Bounds", '''arr = [1, 2, 3]
elem = arr[10]
'''),

    # 17. Erroring Program: KeyError
    ("Error: KeyError Missing Dict Key", '''d = {"name": "Alice"}
val = d["age"]
''')
]

def main():
    print("==========================================================================")
    print("DEVARENA INDEPENDENT ORACLE INVARIANT & EQUIVALENCE TEST SUITE")
    print("==========================================================================\n")

    import subprocess
    # Load 20 presets from presets.js
    node_cmd = """
    require("./js/presets.js");
    console.log(JSON.stringify(global.PRESETS));
    """
    try:
        preset_out = subprocess.check_output(["node", "-e", node_cmd], cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        presets_dict = json.loads(preset_out)
        for k, code in presets_dict.items():
            CORPUS.append((f"Preset: {k}", code))
    except Exception as e:
        print(f"Warning: could not load presets.js: {e}")

    passed_count = 0
    total_count = len(CORPUS)

    for tc in CORPUS:
        name, code = tc
        res = verify_program(name, code)
        if res["passed"]:
            passed_count += 1
            print(f"✓ PASS: {name.ljust(48)} ({res['steps']} steps, All Invariants OK)")
        else:
            print(f"✗ FAIL: {name}")
            for err in res["errors"]:
                print(f"    - {err}")

    print("\n==========================================================================")
    print(f"ORACLE VERIFICATION SUMMARY: {passed_count} / {total_count} PASSED ({(passed_count*100/total_count):.1f}%)")
    print("==========================================================================")

    if passed_count != total_count:
        sys.exit(1)

if __name__ == '__main__':
    main()
