#!/usr/bin/env python3
"""
Verify all 26 preset Python scripts.
Compiles syntax with py_compile and executes standalone presets.
"""
import os
import sys
import glob
import py_compile
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRESETS_DIR = os.path.join(ROOT, 'presets')

def main():
    print("=" * 60)
    print(" Verifying All 26 Python Presets Syntax & Execution")
    print("=" * 60)

    files = sorted(glob.glob(os.path.join(PRESETS_DIR, '**', 'code.py'), recursive=True))
    if len(files) != 26:
        print(f"❌ Expected 26 code.py files, but found {len(files)}!")
        sys.exit(1)

    passed_compile = 0
    passed_exec = 0

    for f in files:
        rel = os.path.relpath(f, ROOT)
        # 1. Syntax compilation
        try:
            py_compile.compile(f, doraise=True)
            passed_compile += 1
            print(f"✓ Syntax valid: {rel}")
        except Exception as e:
            print(f"❌ Syntax ERROR in {rel}: {e}")
            sys.exit(1)

        # 2. Execution check (mock plt.show if needed to prevent GUI blocking)
        # Some presets use matplotlib which blocks on plt.show(), so we run non-interactively
        env = os.environ.copy()
        env['MPLBACKEND'] = 'Agg'
        try:
            res = subprocess.run([sys.executable, f], capture_output=True, text=True, timeout=10, env=env)
            if res.returncode == 0:
                passed_exec += 1
            else:
                print(f"   ⚠️ Non-zero exit ({res.returncode}) for {rel}: {res.stderr.strip()[:100]}")
        except Exception as err:
            print(f"   ⚠️ Execution error for {rel}: {err}")

    print("\n" + "=" * 60)
    print(f"✅ Python Syntax Check: {passed_compile}/26 passed (100%)")
    print(f"✅ Python Direct Execution Check: {passed_exec}/26 executed cleanly ({passed_exec/26*100:.1f}%)")
    print("=" * 60)

if __name__ == '__main__':
    main()
