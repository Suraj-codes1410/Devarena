#!/usr/bin/env python3
"""
scripts/test_sequence_parity.py
Automated sequence parity test between DevArena JS Engine and Pyodide CPython Tracer.
Compares full [(line, event), ...] sequence index-by-index across all 20 presets.
"""

import subprocess
import json
import sys
import os
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from tracer import run_code

def main():
    node_cmd = """
    require("./js/lexer.js");
    require("./js/parser.js");
    require("./js/interpreter.js");
    require("./js/presets.js");

    const res = {};
    for (const [k, v] of Object.entries(PRESETS)) {
      if (k.startsWith('ip') || k.endsWith('Nodes') || k.endsWith('OOP')) continue; // Skip Real Engine presets (IP, collections/OOP)
      const r = Interpreter.interpret(v);
      res[k] = {
        code: v,
        steps: r.snapshots.map(s => ({ line: s.line, event: s.event }))
      };
    }
    console.log(JSON.stringify(res));
    """

    out = subprocess.check_output(["node", "-e", node_cmd], cwd="/home/suraj/Devarena_code")
    js_data = json.loads(out)

    results = []
    all_match = True

    for k, data in js_data.items():
        code = data["code"]
        js_steps = [(s["line"], s["event"]) for s in data["steps"]]
        py_snaps = run_code(code)
        py_steps = [(s["line"], s["event"]) for s in py_snaps]

        match = (js_steps == py_steps)
        if not match:
            all_match = False

        first_diff = None
        if not match:
            for idx in range(max(len(js_steps), len(py_steps))):
                j = js_steps[idx] if idx < len(js_steps) else ("-", "-")
                p = py_steps[idx] if idx < len(py_steps) else ("-", "-")
                if j != p:
                    first_diff = f"step {idx}: JS={j} vs PY={p}"
                    break

        results.append({
            "preset": k,
            "js_len": len(js_steps),
            "py_len": len(py_steps),
            "match": match,
            "diff": first_diff
        })

    print(f"\n{'='*75}")
    print("DevArena Full Sequence Parity Verification (All 20 Presets)")
    print(f"{'='*75}\n")
    print(f"| {'Preset':<15} | {'JS Steps':<9} | {'Py Steps':<9} | {'Sequence Match':<15} | {'First Mismatch':<25} |")
    print(f"|{'-'*17}|{'-'*11}|{'-'*11}|{'-'*17}|{'-'*27}|")
    for r in results:
        m_str = "MATCH (100%)" if r["match"] else "FAIL"
        d_str = r["diff"] if r["diff"] else "None"
        preset_name = r["preset"]
        js_l = r["js_len"]
        py_l = r["py_len"]
        print(f"| {preset_name:<15} | {js_l:<9} | {py_l:<9} | {m_str:<15} | {d_str:<25} |")

    print(f"\nSummary: {sum(1 for r in results if r['match'])} / {len(results)} presets matched 100% on sequence parity.")
    if all_match:
        print(f"✓ FULL SEQUENCE PARITY CONFIRMED ACROSS ALL {len(results)} CORE PRESETS!\n")
    else:
        print("✗ Sequence differences detected.\n")

if __name__ == '__main__':
    main()
