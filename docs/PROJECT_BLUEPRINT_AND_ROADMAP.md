# DevArena Studio: Master Project Blueprint, Completed Work & Future Roadmap

> **Platform:** DevArena Studio — CBSE Class 11 & 12 Computer Science (083) / Informatics Practices (065) Visualizer  
> **Architecture:** Dual-Engine Visual Execution Runtime (Instant AST JS Engine + CPython 3.14 Pyodide Web Worker)  
> **Status:** Phase 2 Complete (Parity, Watchdogs, Differential, & Oracles Verified) — Moving to Pre-Toggle UI  
> **Current Date:** October 2026  

---

## 1. Project Mission & Educational Vision

### 1.1 The Problem in Secondary Computer Science Education
Teaching programming to high school students (specifically CBSE Class 11 and 12 Computer Science code 083 and Informatics Practices code 065) presents a fundamental cognitive hurdle: **code is static text, but execution is dynamic state**.

Beginners routinely struggle with invisible machine states:
1. **The Symbol Table & Variable Lifecycle**: Believing variables are "equations" rather than memory storage locations.
2. **Reference Semantics & Aliasing**: Failing to realize that assigning one list to another (`b = a`) copies the memory pointer, not the elements.
3. **Activation Records & Recursion**: Not understanding how call frames stack up on the call stack and unwind upon returning.
4. **Conditional Control Flow & Loop Invariants**: Misunderstanding how branch conditions evaluate at runtime and how variables evolve across iterations.
5. **From Source to Machine**: Complete disconnect between Python source syntax and underlying virtual machine bytecodes (operand stacks, instruction pointers, ALU flags).

### 1.2 The DevArena Studio Vision
DevArena Studio bridges this gap by turning every Python execution into an interactive, multi-dimensional, step-by-step physical simulation:
- **Story Cards**: Physical analogies for every step (*"Label 'a' was tied to the existing list on the heap"*).
- **Blackboard Trace Table**: Automated, step-by-step CBSE dry-run audit trail matching board exam marking schemes.
- **Memory Cubbyholes & Heap Aliasing**: Visual symbol table with highlighted changed variables and heap object pointers.
- **Activation Record Call Stack**: Visual nested call frames showing parameter binding and frame popping.
- **Bytecode & Cafeteria Tray Stack (PVM)**: Disassembled CPython instructions with an animated operand stack tray.

```mermaid
flowchart TD
    StudentCode["Student Python Source Code"] --> Splitter{"Engine Selector"}
    
    subgraph InstantEngine["⚡ Instant JS Engine (Default)"]
        Lexer["Custom Lexer"] --> Parser["Recursive Descent AST Parser"]
        Parser --> Interpreter["AST Tree-Walking Interpreter"]
        Interpreter --> SnapshotsA["Snapshot Stream (In-Memory)"]
    end
    
    subgraph RealEngine["🐍 Real Python Engine (CPython 3.14)"]
        Worker["Web Worker (Isolated Thread)"] --> Pyodide["Pyodide 314.0.7 WASM"]
        Pyodide --> CPython["CPython 3.14.2 Core"]
        CPython --> Tracer["tracer.py (sys.settrace + sys.monitoring)"]
        Tracer --> IPC["Streaming Chunks & Patches"]
        IPC --> Adapter["Adapter (Snapshot Reconciler)"]
        Adapter --> SnapshotsB["Snapshot Stream (Contract Aligned)"]
    end
    
    Splitter -->|Default / Instant Offline| InstantEngine
    Splitter -->|Opt-In / Advanced CBSE| RealEngine
    
    SnapshotsA --> UnifiedUI["Unified Educational UI"]
    SnapshotsB --> UnifiedUI
    
    subgraph UnifiedUI["Unified DevArena Studio UI"]
        Story["Story Card Panel"]
        Memory["Memory Boxes (Symbol Table & Heap)"]
        Stack["Activation Record Call Stack"]
        Table["Blackboard Trace Table"]
        PVM["Virtual Machine Bytecode Tray Stack"]
    end
```

---

## 2. The Dual-Engine Strategy: Instant vs. Real Python

To deliver the ideal classroom experience across modern developer laptops, budget Chromebooks, and low-end offline school computer labs, DevArena employs a **Dual-Engine Architecture**:

| Dimension | ⚡ Instant Engine (JavaScript AST) | 🐍 Real Python Engine (Pyodide CPython 3.14) |
| :--- | :--- | :--- |
| **Execution Method** | Custom hand-written AST interpreter (`interpreter.js`) | Genuine CPython 3.14 compiled to WebAssembly |
| **Startup Latency** | **< 5 milliseconds** (instantaneous, zero overhead) | **~1,950–2,100 ms** (modern) / **~4.5–7.0 s** (low-end lab) |
| **Offline Capability** | 100% offline, works even from `file://` double-click | Self-hosted in repo; requires local HTTP origin (`serve.py`) |
| **Memory Footprint** | Negligible (< 2 MB RAM) | ~80–120 MB RAM in dedicated worker thread |
| **Download Footprint** | **0 KB** (bundled in initial HTML/JS bundle) | **13.00 MB** (cached permanently after 1st load) |
| **Language Support** | CBSE core subset (loops, functions, lists, dicts) | 100% full Python 3.14 language specification |
| **Standard Library** | Simulated `print`, `len`, `range`, `append` | Full CBSE stdlib: `math`, `random`, `csv`, `json`, `datetime` |
| **Arbitrary Precision** | Limited to 64-bit IEEE double float precision | Arbitrary precision integers (`10**100` exact) |
| **Error Handling** | Basic syntax and runtime messages | Genuine tracebacks, exception chaining, `try/except/finally` |
| **Primary Use Case** | Classroom daily dry-runs, homework, quick checks | Practical projects, standard library, OOP, advanced CBSE |

---

## 3. Comprehensive Summary of Work Completed Till Now

Over an intensive multi-turn engineering sprint, we have taken the Real Python engine from an architectural design document to a battle-tested, mathematically verified, fully compliant runtime.

### Phase 1: Engine-Agnostic Snapshot Contract & Value Model
- Designed the unified `Snapshot` schema so that no UI component branches on engine type.
- Implemented deep value serialization (`serialize_val`, `serialize_scope`, `diff_scope`):
  - Safe 64-bit integer handling: values exceeding JS `MAX_SAFE_INTEGER` ($2^{53} - 1$) are flagged with `is_bigint: true`.
  - IEEE-754 special floats (`nan`, `inf`, `-inf`) stringified cleanly for JSON transport.
  - Container fingerprinting: `hash(tuple(map(id, items)))` up to 10,000 elements for instant detection of in-place list mutations.
  - Circular reference protection memoization.

### Phase 2: Python Tracing Harness (`tracer.py`)
- Engineered a zero-dependency CPython tracer executing inside a clean single-namespace (`exec(code_obj, user_globals)`).
- **Per-Frame Pending Step Architecture**: Pre-emits static statement metadata (line number, raw source, disassembled bytecodes), and dynamically backfills mutable runtime data (locals, globals, changed variables, branch inferences, narrative explanations) as execution advances.
- **AST Synthesizer & Condition Inference (`AstAnalyzer`)**: Pre-indexes AST nodes to detect multi-line expressions, return statements, and branch targets.
- **Curriculum Allowlist**: Scoped safe imports for CBSE modules (`math`, `random`, `statistics`, `string`, `datetime`, `collections`, `itertools`, `csv`, `json`, `pickle`, `os`, `copy`).

### Phase 3: Worker Lifecycle, Streaming Protocol & Watchdogs
- Implemented `js/engine-real-python.js` and `js/pyodide-worker.js`.
- **Hybrid Streaming**:
  - Per-event immediate flush for the first 100 steps to guarantee instant UI rendering of student code.
  - Batched flush every 20 steps or 20 ms thereafter to prevent IPC buffer flooding on large loops.
- **Multi-Tiered Watchdog Safety**:
  - **In-Tracer Step Cap**: `DevarenaStepLimit` halted at 2,000 steps in ~130 ms.
  - **Main-Thread Watchdog (3.0s Hard Limit)**: Automatically terminates frozen workers if student code hangs inside C-level operations (e.g. `x = 10**100000000`) or swallows step caps with bare `except:`.
  - **Partial Trace Recovery**: Preserves all completed statements prior to the hang, marks the interrupted step with an amber `[⏱️ Interrupted]` badge, and provides educational feedback.
  - **Background Replacement Worker Warming**: Immediately starts warming a fresh replacement worker upon termination, so subsequent student runs execute in ~2.0 s without manual browser reload.

### Phase 4: Differential Parity & Bug Elimination
- **Sequence Parity (All 20 Presets)**: Attained **20 / 20 (100.0%) exact sequence match** across all CBSE presets (`recursion`, `quickSort`, `mergeSort`, `graphDFS`, `graphBFS`, `binarySearch`, `bubbleSort`, etc.).
- **Fresh Unseen Programs (Generalization Test)**: Wrote and executed 20 fresh algorithmic programs; achieved **20 / 20 (100.0%) exact sequence parity** with zero rule tuning.
- **Recursion Condition Inference Fix**: Resolved a critical bug where suppressed return lines bypassed condition backfilling on return, falsely reporting `Condition (n <= 1) evaluated to False` on step 9 of `fact(4)`. Added unit tests (`test_if_cond_return_taken`, `test_if_cond_return_not_taken`).
- **Standard Output Timing**: Eliminated a subtle retrospective stdout leak in `graphDFS` where function call snapshots inherited output printed inside the function before it returned. Standard output parity is now **850 / 850 (100.0%)**.
- **JS Engine Historical Stack Fix**: Corrected a long-standing shallow-copy bug in the JS interpreter (`cloneCallStack`), where sorting an array in-place mutated the argument records of past call frames. UI Stack panel parity rose to **83.1%**.
- **DOM Selector Correction**: Resolved a false-positive DOM test contradiction (`memory-container` typo vs `memory-boxes-container`), confirming honest memory panel parity at **82.2%**.
- **Error Step Cleanup**: Cleared `changed: []` on fatal exception snapshots and added red `[💥 Error]` badge styling.

### Phase 5: Independent Oracle Invariant Verification
- Created `scripts/test_oracle_checks.py` to audit the tracer against an un-instrumented baseline `exec()`:
  - **37 / 37 Programs Passed (100.0%)**: Covered OOP classes, `try/except/finally`, `for-else`, `while-else`, tuple unpacking, multi-line statements, default arguments, and runtime errors.
  - **Invariants Verified on Every Step**: `depth == len(callStack)`, `1 <= line <= total_lines`, zero `"undefined"`, and zero unresolved pending steps after `DONE`.

### Phase 6: Headless Chromium CDP Verification & Real App-Path Screenshots
- Executed full headless browser smoke tests and benchmarks over HTTP loopback.
- Implemented a **Global Token-Bucket Bandwidth Limiter** (10.00 Mbps total aggregate cap across all connections):
  - Transferred 13.00 MB in 13.05 s total cold start (10.91 s wire transfer + 2.15 s WASM compilation and stdlib init).
- Generated 4 synchronized real app-path screenshots with synchronized editor code, loaded tags, highlighted gutters, story cards, and step scrubbers:
  - `screenshot_recursion.png`
  - `screenshot_aliasing.png`
  - `screenshot_error.png`
  - `screenshot_incomplete.png`

---

## 4. Architectural Verification Metrics Summary

```
========================================================================================
CURRENT SYSTEM VERIFICATION SCORECARD
========================================================================================
Preset Sequence Parity (20 presets):             20 / 20   (100.0% EXACT)
Fresh Algorithmic Programs (20 unseen):           20 / 20   (100.0% EXACT)
Independent Oracle Invariants (37 programs):      37 / 37   (100.0% PASSED)
Golden Browser Tests (CDP headless Chromium):     19 / 19   (100.0% PASSED)
Tracer Unit Tests (test_tracer.py):               27 / 27   (100.0% PASSED in 0.11s)

850 Field-Level Step Comparison (Differential):
- Event Kind Parity:                              850 / 850 (100.0%)
- Activation Stack Depth:                         850 / 850 (100.0%)
- Branch Condition Inference:                     850 / 850 (100.0%)
- Standard Output Synchronization:                850 / 850 (100.0%)
- Changed Variables Set:                          754 / 850 (88.7%)  [JS bugs documented]
- Local Variables Display:                        745 / 850 (87.6%)  [Caller-scoping aligned]
- UI Call Stack Panel DOM:                        706 / 850 (83.1%)  [Args deep-cloning applied]
- UI Memory Panel DOM:                            699 / 850 (82.2%)  [DOM selector corrected]
========================================================================================
```

---

## 5. Exhaustive Future Roadmap for DevArena Studio

The project is structured into distinct, sequential milestones.

```mermaid
flowchart LR
    M1["Phase A<br>Pre-Toggle UI<br>(Hidden Preview Flag)"] --> M2["Phase B<br>Service Worker Cache<br>& Lab LAN Server"]
    M2 --> M3["Phase C<br>CBSE Module Expansion<br>(Math, Random, CSV, OOP)"]
    M3 --> M4["Phase D<br>Time-Travel Scrubbing<br>& Dry-Run Worksheets"]
    M4 --> M5["Phase E<br>Production Release<br>& Classroom Deployment"]
```

---

### Phase A: Engine Toggle UI Behind Hidden Feature Flag (Immediate Next Step)
*Objective: Build the user-facing toggle and progress indicators without exposing them to students by default.*

1. **Toolbar Engine Toggle Widget**:
   - Location: Right side of editor header in `index.html`.
   - Hidden by default; activated only if `localStorage.getItem('devarena_cpython_preview') === 'true'` or query param `?engine=real`.
   - Dual-segmented pill button: `[ ⚡ Instant ] [ 🐍 Real Python ]`.
   - Hover tooltip explaining the educational tradeoffs.
2. **Real-Time Initialization Pill & Progress Bar**:
   - States: `Uninitialized` $\rightarrow$ `Loading (XX%)` $\rightarrow$ `Ready` $\rightarrow$ `Executing...`.
   - Connects to byte-progress stream during asset download.
3. **Smart Educational Fallback & Suggestion Pill**:
   - When student types code that the Instant engine cannot run (e.g., `import math`, `class Node:`, `try:`, or complex slicing):
     - Instant engine raises `EngineLimitation`.
     - UI displays a polite, actionable banner:
       > *"💡 This code uses standard library modules / advanced Python syntax. [Run with Real Python 🐍]"*
4. **Offline `file://` Safeguard**:
   - When opened via `file://`, the toggle pill is locked with a lock badge `[🔒 file:// mode]`.
   - Tooltip informs: *"Real Python Web Workers require an HTTP server. Run `python3 serve.py` or use the Instant Engine!"*

---

### Phase B: School Lab LAN Hosting & Service Worker Offline Caching
*Objective: Ensure 30 students in a computer lab can load Real Python simultaneously without internet access.*

1. **Service Worker Implementation (`sw.js`)**:
   - Cache key: `devarena-pyodide-v314`.
   - Pre-caches `pyodide.asm.wasm`, `python_stdlib.zip`, `pyodide.asm.mjs`, `pyodide-lock.json`, and `tracer.py`.
   - Implements Cache-First routing: wire transfer happens strictly **once per workstation**.
   - Subsequent visits load from local disk in **0 ms network time**.
2. **Multi-Threaded Classroom Server (`serve.py`)**:
   - Built on `socketserver.ThreadingMixIn` and `http.server.SimpleHTTPRequestHandler`.
   - Adds immutable caching headers: `Cache-Control: public, max-age=31536000, immutable`.
   - Benchmarked to serve 30 concurrent student requests in **< 35 seconds** across a standard 100 Mbps lab switch.

---

### Phase C: Curriculum Expansion for CBSE Class 11 & 12
*Objective: Bring the full power of real standard libraries into visualizer dry-runs.*

1. **Random & Math Visualization**:
   - Visualizing pseudo-random state transitions (`random.randint`, `random.choice`, `random.shuffle`) with seed displays.
   - Exact mathematical functions (`math.sqrt`, `math.gcd`, `math.factorial`).
2. **CSV & File Handling Dry-Run Table**:
   - In CBSE Class 12, students write programs reading/writing CSV files (`csv.reader`, `csv.writer`).
   - Virtual MEMFS file tab: visualizes simulated `.csv` files as interactive spreadsheets alongside code execution.
3. **OOP & Object Memory Visualizer**:
   - Visual representation of user-defined classes (`class Student: ...`, `class Node: ...`).
   - Distinguishes between Class Namespace attributes and Instance Attribute cubbyholes.
   - Visual pointer arrows connecting instances to class blueprints.
4. **Data Structures: Linked Lists & Binary Trees**:
   - Automatic visual pointer tree rendering for recursive data structures (`Node(data, next)` and `TreeNode(data, left, right)`).

---

### Phase D: Pedagogical Enhancements & Classroom Productivity
*Objective: Streamline teacher grading, lab records, and student self-assessment.*

1. **Automated CBSE Practical Lab Record Generator**:
   - Students complete an algorithm visual run.
   - Clicking `[Export Lab Record]` generates a formatted, print-ready PDF containing:
     - Problem Statement & Objective
     - Python Source Code with syntax highlighting
     - Complete Step-by-Step Blackboard Dry-Run Trace Table
     - Final Console Output
     - Date, Student Name, Roll Number, and Teacher Signature Block
2. **Interactive Stepper Scrubber & Bookmarks**:
   - Clickable timeline scrubber to jump instantly to:
     - Function calls / returns
     - Peak recursion depth
     - First runtime exception
     - Loop iteration boundaries
3. **Interactive "Predict the Next Step" Challenge Mode**:
   - Freezes execution before line evaluation.
   - Prompts the student: *"What will be the value of 'arr[j]' after this step?"*
   - Immediate feedback aligning with CBSE viva-voce examination questions.

---

## 6. Engineering Conventions & Quality Gates

To maintain institutional code quality across all future development, every change must satisfy the following gates:

1. **Local Git Discipline**:
   - All feature work developed locally on dedicated branches (`feature/real-cpython-engine`).
   - Zero remote pushes without explicit user command.
2. **The 5-Axis Verification Gate**:
   - **Sequence Parity**: `python3 scripts/test_sequence_parity.py` must maintain 20/20 presets.
   - **Generalization**: `python3 scripts/run_differential_fresh_20.py` must maintain 20/20 fresh matches.
   - **Oracle Invariants**: `python3 scripts/test_oracle_checks.py` must maintain 100% pass rate.
   - **Tracer Units**: `python3 test_tracer.py` must pass in < 0.2s.
   - **Real Browser CDP**: `scripts/test_browser_smoke_and_bench.js` must verify worker lifecycle and watchdog timeouts.
3. **Preservation of Educational Intent**:
   - Visual analogies (Memory Boxes, Cafeteria Trays, Story Cards) take precedence over raw debugger text.
   - Messages must remain encouraging, precise, and aligned with CBSE board examination terminology.
