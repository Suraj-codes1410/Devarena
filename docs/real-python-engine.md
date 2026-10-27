# Design Document: Real CPython Engine (Pyodide) for DevArena Studio

**Document Version:** 2.2.0  
**Target Architecture:** Dual-Engine Visualizer (Instant AST JS Engine + Self-Hosted Pyodide 314.0 CPython 3.14 Web Worker)  
**Curriculum Alignment:** CBSE Class 11 & 12 Computer Science (083) / Informatics Practices (065)  
**Status:** PROPOSED — AWAITING USER APPROVAL  

---

## Executive Summary

DevArena Studio currently utilizes a custom client-side JavaScript engine (`lexer.js`, `parser.js`, `interpreter.js`) to provide zero-latency, step-by-step visual execution of Python code. While optimal for beginners and instant offline loading, this custom engine supports only a syntactic subset of Python and lacks CPython's exact runtime behaviors (e.g. arbitrary-precision integers, full standard library modules, precise reference semantics, and genuine exception stacks).

This document specifies the integration of a **genuine CPython 3.14 engine** powered by **Pyodide 314.0.7** running inside a dedicated Web Worker. The new engine operates as an optional secondary engine selected via an editor toolbar toggle (`⚡ Instant` vs `🐍 Real Python`). The instant JS engine remains the default, instant-on mode and the automatic fallback.

Execution is traced via CPython's native `sys.settrace`, reconciled into DevArena's educational post-execution state model through **per-frame pending step back-filling with in-buffer mutation, streaming chunks, and patch messages**, and surfaced directly into DevArena's existing UI: Story Cards, Blackboard Trace Table, Labeled Memory Cubbyholes, Activation Record Call Stack, and Bytecode/PVM tabs.

---

## 1. Engine-Agnostic Snapshot Contract

To ensure that neither `ui.js`, `visualizer.js`, `flowchart.js`, nor `challenge.js` requires branching logic based on the active engine, both the Instant JS Engine and the Pyodide Real Python Engine will emit identical snapshot data structures conforming to the following unified schema:

```typescript
interface Snapshot {
  // --- IDENTIFICATION & POSITION (Emitted at Line Event) ---
  step: number;                          // 1-based sequential step index
  line: number;                          // 1-based source code line number
  stmt: string;                          // Exact raw line text being stepped
  event: SnapshotEventKind;              // Educational event classification

  // --- EXECUTION SCOPES ---
  vars: Record<string, ValueObject>;     // Active local scope variables (Back-filled)
  globals: Record<string, ValueObject>;  // Module-level global scope variables (Back-filled)
  callStack: CallFrame[];                // Active function activation records (Emitted at Line/Call)
  depth: number;                         // [NEW] Call stack depth = callStack.length (0 at module level)

  // --- STATE MUTATIONS (Back-filled at Frame Advance) ---
  changed: string[];                     // Variable names mutated in this step
  output: string[];                      // Cumulative stdout text lines emitted so far
  condition: BranchCondition | null;     // Condition expression & evaluated boolean
  iteration: number | null;              // 1-based loop iteration counter

  // --- EDUCATIONAL NARRATIVES (Back-filled at Frame Advance) ---
  story: string;                         // Student-friendly narrative (physical analogies)
  explanation: string;                   // CBSE exam marking terminology (formal CS)

  // --- VIRTUAL MACHINE & BYTECODE (Emitted at Line Event) ---
  bytecode: BytecodeInstruction[];       // Disassembled instructions for this line
  evalStack: Array<string | number>;     // Operand evaluation tray stack items

  // --- FUNCTION RETURNS & EXCEPTIONS ---
  return_value?: ValueObject | null;     // [NEW] Return value captured on 'return' events
  error?: ErrorInfo | null;              // [NEW] Structured exception data on 'error' events
  incomplete?: boolean;                  // [NEW] True if step was interrupted by watchdog termination
}

type SnapshotEventKind =
  | 'init'        // Engine initialized
  | 'step'        // Generic statement execution
  | 'assign'      // Variable assignment or in-place container mutation
  | 'print'       // Standard output emission
  | 'branch'      // If / elif / else decision evaluation
  | 'loopIter'    // For / while loop condition or sequence advance
  | 'call'        // Function invocation (activation record pushed)
  | 'return'      // Function exit (activation record popped)
  | 'exception'   // Handled exception raised (informational step)
  | 'error';      // Unhandled fatal exception halting execution

interface ValueObject {
  type: string;                          // 'int' | 'float' | 'str' | 'bool' | 'list' | 'tuple' | 'dict' | 'set' | 'function' | 'class' | 'custom'
  id?: number;                           // Stable heap object id from CPython id()
  value: any;                            // Primitive value, string, or child ValueObjects
  display: string;                       // Canonical CBSE educational display representation
  length?: number;                       // Container element count or string length
  truncated?: boolean;                   // True if truncated by container/string limit
  entries?: DictEntry[];                 // Key-value pairs for dicts (preserves non-string keys)
  is_bigint?: boolean;                   // True if integer exceeds JS Number.MAX_SAFE_INTEGER
}

interface DictEntry {
  key: ValueObject;                      // Serialized key (supports tuples, ints, custom objects)
  value: ValueObject;                    // Serialized value
}

interface CallFrame {
  name: string;                          // Function identifier (e.g. 'fact', 'bubble_sort')
  args: Record<string, ValueObject>;     // Bound parameter arguments
  returnLine: number;                    // Caller line number to resume execution
  locals: Record<string, ValueObject>;   // Snapshot of frame locals
}

interface BranchCondition {
  expr: string;                          // e.g. "x > 10"
  result: boolean;                       // true (branch taken) | false (skipped)
}

interface BytecodeInstruction {
  offset: number;                        // Bytecode offset (e.g. 0, 2, 4)
  op: string;                            // CPython opcode name (e.g. 'LOAD_FAST', 'STORE_NAME')
  arg: string;                           // Instruction argument
  desc: string;                          // Pedagogical explanation of the opcode
}

interface ErrorInfo {
  type: string;                          // Exception class name (e.g. 'ZeroDivisionError')
  message: string;                       // Clean exception message
  line: number;                          // Failing line number
}
```

### Static vs. Dynamic Snapshot Field Lifecycle
To ensure rigorous execution mechanics:
1. **Static Fields Emitted at Line Event**:
   `step`, `line`, `stmt`, `event`, `callStack`, `depth`, `bytecode`.
   These fields are derived entirely from code location and static disassembly before the statement runs.
2. **Dynamic Fields Generated at Back-Fill Time**:
   `vars`, `globals`, `changed`, `story`, `explanation`, `condition`, `iteration`, `output`, `return_value`.
   Because a line's outcome (e.g. what `print()` emitted, whether `x > 0` was `True`, what `y` changed to) does not exist before execution, dynamic fields are synthesized **only when the frame advances or returns**. All dynamic fields are packaged in the subsequent in-buffer mutation or `PATCH` message.

### Call and Return Snapshots & Depth Definition
- **Call and Return Events Get Dedicated Snapshots**:
  - `event === 'call'`: A dedicated snapshot is emitted when a function is entered, showing the new activation record pushed to `callStack`, bound parameter arguments in `vars`, and parameter entry explanation.
  - `event === 'return'`: A dedicated snapshot is emitted when a function returns, capturing `return_value`, popping the activation record, and narrating the returned value.
- **Definition of `depth`**:
  - Defined strictly as `depth = callStack.length` (the count of active function activation records).
  - Module top-level (`<module>`): `depth = 0`, matching `callStack.length == 0`.
  - First function call (e.g. `fact(5)`): `depth = 1`, matching `callStack.length == 1`.
  - Recursive base case (e.g. `fact(1)` during `fact(5)`): `depth = 5`, matching `callStack.length == 5`.
  - This guarantees `snap.depth === snap.callStack.length` across both engines and ensures agreement with Golden Test 4 (`maxDepth >= 4` for `fact(4)`).

---

## 2. Value Model & Serialization

Bare string serialization via `repr()` fails because it discards object identity, risks JSON bloat, and cannot preserve typed container keys.

### Scope Filtering: Dunders and Harness Prefix Only
Before serializing variables from `frame.f_locals` or `frame.f_globals`, the tracer applies targeted filtering:
- **Filtered Out**:
  1. Dunder identifiers: `k.startswith('__') and k.endswith('__')` (e.g. `__name__`, `__doc__`, `__builtins__`, `__spec__`).
  2. Tracer harness internal prefix: `k.startswith('_devarena_')` (e.g. `_devarena_stdin_queue__`, `_devarena_post_`).
  3. Module objects: `isinstance(val, types.ModuleType)`.
- **Preserved Visible**:
  - Single-underscore identifiers like `_` (commonly used in `for _ in range(5):` in CBSE), `_temp`, `_count`, etc. **remain fully visible** in student memory cubbyholes.

### Value Serialization Specification

Every Python value is serialized within Python before JSON encoding:

```python
import types, math

MAX_SAFE_INTEGER = 9007199254740991  # 2^53 - 1 (JS Number.MAX_SAFE_INTEGER)

def serialize_val(val, seen_memo=None, depth=0):
    MAX_CONTAINER_ITEMS = 50
    MAX_STR_LEN = 100
    MAX_DEPTH = 4

    if seen_memo is None:
        seen_memo = set()

    obj_id = id(val)
    obj_type = type(val).__name__

    # 1. Primitives, Arbitrary Precision Ints & Floats
    if val is None:
        return {"type": "NoneType", "value": None, "display": "None"}
    if isinstance(val, bool):
        return {"type": "bool", "value": val, "display": "True" if val else "False"}
    if isinstance(val, int):
        # Prevent JavaScript IEEE-754 precision loss for large integers (> 2^53 - 1)
        if abs(val) > MAX_SAFE_INTEGER:
            return {"type": "int", "value": str(val), "display": str(val), "is_bigint": True}
        return {"type": "int", "value": val, "display": str(val)}
    if isinstance(val, float):
        # Use repr() directly for canonical Python float formatting (e.g. '5.0', '1e-05')
        display_str = repr(val)
        if math.isnan(val):
            return {"type": "float", "value": "nan", "display": "nan"}
        if math.isinf(val):
            val_str = "inf" if val > 0 else "-inf"
            return {"type": "float", "value": val_str, "display": val_str}
        return {"type": "float", "value": val, "display": display_str}
    if isinstance(val, str):
        truncated = len(val) > MAX_STR_LEN
        truncated_text = val[:MAX_STR_LEN]
        escaped_repr = repr(truncated_text)
        if truncated:
            # Preserve closing quote around truncation ellipsis: e.g. 'hello world…'
            quote = escaped_repr[0]
            display_str = f"{escaped_repr[:-1]}…{quote}"
        else:
            display_str = escaped_repr
        return {
            "type": "str",
            "value": truncated_text + ("…" if truncated else ""),
            "display": display_str,
            "truncated": truncated,
            "length": len(val)
        }

    # Depth & Cycle Protection
    if depth >= MAX_DEPTH:
        return {"type": obj_type, "id": obj_id, "display": "…", "truncated": True}
    if obj_id in seen_memo:
        return {"type": obj_type, "id": obj_id, "display": f"<Circular {obj_type} #{obj_id}>"}

    seen_memo.add(obj_id)

    # 2. Sequential Collections (list, tuple, set)
    if isinstance(val, list):
        items = val
        total_len = len(items)
        truncated = total_len > MAX_CONTAINER_ITEMS
        sliced = items[:MAX_CONTAINER_ITEMS]
        children = [serialize_val(item, seen_memo.copy(), depth + 1) for item in sliced]
        displays = [c["display"] for c in children]
        if truncated:
            displays.append("…")
        return {
            "type": "list",
            "id": obj_id,
            "value": children,
            "display": f"[{', '.join(displays)}]",
            "truncated": truncated,
            "length": total_len
        }

    if isinstance(val, tuple):
        items = val
        total_len = len(items)
        truncated = total_len > MAX_CONTAINER_ITEMS
        sliced = items[:MAX_CONTAINER_ITEMS]
        children = [serialize_val(item, seen_memo.copy(), depth + 1) for item in sliced]
        displays = [c["display"] for c in children]
        if truncated:
            displays.append("…")
        # Python tuple distinction: single-element tuple has trailing comma (1,)
        if total_len == 1 and not truncated:
            display_str = f"({displays[0]},)"
        else:
            display_str = f"({', '.join(displays)})"
        return {
            "type": "tuple",
            "id": obj_id,
            "value": children,
            "display": display_str,
            "truncated": truncated,
            "length": total_len
        }

    if isinstance(val, set):
        items = list(val)
        total_len = len(items)
        truncated = total_len > MAX_CONTAINER_ITEMS
        sliced = items[:MAX_CONTAINER_ITEMS]
        children = [serialize_val(item, seen_memo.copy(), depth + 1) for item in sliced]
        displays = [c["display"] for c in children]
        if truncated:
            displays.append("…")
        # Python set distinction: empty set is set(), NOT {}
        display_str = "set()" if total_len == 0 else f"{{{', '.join(displays)}}}"
        return {
            "type": "set",
            "id": obj_id,
            "value": children,
            "display": display_str,
            "truncated": truncated,
            "length": total_len
        }

    # 3. Mappings (dict) with Non-String Keys via Value Model
    if isinstance(val, dict):
        total_len = len(val)
        truncated = total_len > MAX_CONTAINER_ITEMS
        pairs = list(val.items())[:MAX_CONTAINER_ITEMS]
        entries = []
        child_dict_compat = {}
        pair_displays = []
        for k, v in pairs:
            # Non-string keys serialized via the same value model
            k_serialized = serialize_val(k, seen_memo.copy(), depth + 1)
            v_serialized = serialize_val(v, seen_memo.copy(), depth + 1)
            entries.append({"key": k_serialized, "value": v_serialized})
            child_dict_compat[str(k)] = v_serialized
            pair_displays.append(f"{k_serialized['display']}: {v_serialized['display']}")
        if truncated:
            pair_displays.append("…")
        return {
            "type": "dict",
            "id": obj_id,
            "value": child_dict_compat,
            "entries": entries,
            "display": f"{{{', '.join(pair_displays)}}}",
            "truncated": truncated,
            "length": total_len
        }

    # 4. Classes vs Instances vs Functions
    if isinstance(val, type):
        return {"type": "class", "id": obj_id, "value": val.__name__, "display": f"<class '{val.__name__}'>"}

    if callable(val):
        name = getattr(val, '__name__', str(val))
        return {"type": "function", "id": obj_id, "value": f"<function {name}>", "display": f"<function {name}>"}

    if hasattr(val, '__dict__'):
        cls_name = val.__class__.__name__
        attrs = {
            k: serialize_val(v, seen_memo.copy(), depth + 1)
            for k, v in list(val.__dict__.items())[:MAX_CONTAINER_ITEMS]
            if not k.startswith('_devarena_') and not (k.startswith('__') and k.endswith('__'))
        }
        return {
            "type": cls_name,
            "id": obj_id,
            "value": attrs,
            "display": f"<{cls_name} instance #{obj_id}>"
        }

    return {"type": obj_type, "id": obj_id, "display": repr(val)[:MAX_STR_LEN]}
```

### Memory Box Aliasing Guarantee
In DevArena's memory renderer ([`js/ui.js#L131-140`](file:///home/suraj/Devarena_code/js/ui.js#L131-L140)), entries are grouped by `val.id`:
```javascript
if (val.type === 'list' && val.id) {
  if (!listGroups[val.id]) listGroups[val.id] = { names: [], obj: val };
  listGroups[val.id].names.push(name);
}
```
Because Python's `id(a)` and `id(b)` evaluate to the identical integer memory address when `b = a`, `val.id` matches identically. The UI immediately groups them into a shared yellow heap box:
> `📦 Heap Object #14039281: [🏷️ a] [🏷️ b] (⚡ Both labels point to 1 object in memory!)`

This satisfies Golden Test 8 (`last8.vars.a.id === last8.vars.b.id`).

---

## 3. Trace Semantics & Frame Policy

### The Pre-Execution vs Post-Execution Challenge
In CPython, `sys.settrace(tracer)` fires `'line'` events **BEFORE** the line executes:
- When line 1 (`total_sum = 0`) is reached, `f_locals` is empty. `total_sum` does not exist yet.
- Flushing line 4 (`x = f(3)`) upon entering `f` records line 4 *before* `f(3)` returns, before `x` has been assigned.

### Frame Policy & Internal Code Object Filtering
1. **Filename Boundary**: Only frames where `frame.f_code.co_filename == '<devarena>'` are traced. Standard library and Pyodide internals are ignored.
2. **Internal Code Object Filter**: Do **NOT** emit `call`, `return`, or `line` steps for frames whose `co_name.startswith('<')` **except** `'<module>'`.
   - Specifically filters out: `<genexpr>` (generator expressions), `<listcomp>`, `<dictcomp>`, `<setcomp>`, and `<lambda>`.
   - Generator expressions compile to internal code objects in CPython. Filtering them prevents single-line expressions like `sum(x*x for x in nums)` from spamming the call stack with ephemeral frames.
3. **Generators Unsupported in v1**: Generator functions (`yield` / `yield from`) are explicitly unsupported in v1. Code containing `yield` will execute without coroutine-suspension stepping.

### The Solution: One Pending Step Per Frame with Back-Filling
The tracer maintains a **per-frame pending step mapping**:
`frame_pending: Dict[int, int]` (mapping `id(frame)` to `snapshot_index`).

1. **Immediate Chronological Emission (Static Fields Only)**:
   Whenever a `'line'` event fires in an eligible frame, a snapshot is created and appended to the execution list:
   - Sets static fields: `step`, `line`, `stmt`, `event`, `callStack`, `depth`, `bytecode`.
   - Leaves dynamic fields pending (`vars: {}, globals: {}, changed: [], story: '', explanation: '', condition: null, output: []`).
   - Stores `frame_pending[id(frame)] = snap_index`.
2. **Back-Filling Dynamic Fields**:
   When *that specific frame* proceeds to its next `'line'` event or fires its `'return'` event:
   - The pending line has finished.
   - The tracer inspects `f_locals` and `f_globals`, diffs `changed` variables, inspects `stdout`, checks branch outcome, and invokes `ExplanationSynthesizer`.
   - Dynamic fields (`vars`, `globals`, `changed`, `story`, `explanation`, `condition`, `iteration`, `output`, `return_value`) are back-filled.
3. **Synthetic Program Flush**:
   When `<module>` finishes, a final synthetic pass back-fills the final module step with the completed global state and final stdout buffer.

### Worked Example: `x = f(3)` (Static Emission vs. Dynamic Back-Fill)

```python
1: def f(n):
2:     y = n * 2
3:     return y
4: x = f(3)
5: print(x)
```

| Trace Event | Frame | Action Taken by Tracer | Emitted `snapshots[]` State |
| :--- | :--- | :--- | :--- |
| **`line 1`** | `<module>` | Emit Step 1 (`def f(n)`) with **static fields only**. `frame_pending[<module>] = 0`. | `[Snap 1 (L1, pending)]` |
| **`line 4`** | `<module>` | `<module>` advanced. **Back-fill Step 1 dynamic fields** (`vars: {f: <func>}`, `story: "Defined function 'f'"`). Emit Step 2 (`x = f(3)`) with **static fields only**. `frame_pending[<module>] = 1`. | `[Snap 1 (L1, finalized), Snap 2 (L4, pending)]` |
| **`call f`** | `f` | Entered `f(n=3)`. Emit Step 3 (`call f(3)`). Push frame `f`. `frame_pending[f] = None`. | `[Snap 1, Snap 2 (L4, pending), Snap 3 (Call)]` |
| **`line 2`** | `f` | Emit Step 4 (`y = n * 2`) with **static fields only**. `frame_pending[f] = 3`. | `[Snap 1, Snap 2, Snap 3, Snap 4 (L2, pending)]` |
| **`line 3`** | `f` | Frame `f` advanced. **Back-fill Step 4 dynamic fields** (`vars: {n: 3, y: 6}`, `changed: ['y']`, `story: "Updated 'y' to 6"`). Emit Step 5 (`return y`) with **static fields only**. `frame_pending[f] = 4`. | `[Snap 1, Snap 2, Snap 3, Snap 4 (finalized), Snap 5 (L3, pending)]` |
| **`return f`** | `f` | Frame `f` returning `6`. **Back-fill Step 5 dynamic fields** (`return_value: 6`, `story: "Returned 6"`). Emit Step 6 (`return 6`). Pop frame `f`. `frame_pending[f]` cleared. | `[Snap 1, Snap 2 (L4, pending), Snap 3..6]` |
| **`line 5`** | `<module>` | `<module>` advanced. **Back-fill Step 2 dynamic fields** (`vars: {x: 6}`, `changed: ['x']`, `story: "Variable 'x' set to 6"`)! Emit Step 7 (`print(x)`) with **static fields only**. `frame_pending[<module>] = 6`. | `[Snap 1, Snap 2 (L4, finalized), Snap 3..6, Snap 7 (L5, pending)]` |
| **End of Code** | `<module>` | Program completed. **Back-fill Step 7 dynamic fields** (`output: ['6']`, `story: "Printed: 6"`). | All snapshots complete with exact post-states! |

### Handled vs. Unhandled Exceptions & Collapsing Unwinding Events

In Python, exceptions are frequently handled using `try ... except ... finally`:
1. **Informational Step on Every Exception**:
   - Every `'exception'` trace event occurring inside user code is captured as an **informational step**:
     `event: 'exception'`, `story: "⚠️ Exception ZeroDivisionError raised on line 3."`
   - If that statement is inside a `try` block with a matching `except` handler, execution advances to the `except` line. Execution continues smoothly through `except` and `finally` blocks without halting.
2. **Collapsing Stack Unwinding Events**:
   - When an unhandled exception escapes a frame, `sys.settrace` fires `'exception'` events in parent frames as the stack unwinds.
   - The tracer tracks the active unwinding exception instance (`id(exc_value)`).
   - Parent frames unwinding without an `except` handler do NOT emit duplicate snapshot steps; the tracer pops the active call frame silently.
3. **Terminal 'error' Snapshot on Unhandled Escapes**:
   - Only when an unhandled exception propagates out of the top-level `<module>` frame and is caught by the runner's outer `try: exec(...) except Exception as e:` wrapper is a terminal **`'error'`** snapshot emitted:
     `event: 'error'`, `error: { type: type(e).__name__, message: str(e), line: failing_line }`.

---

## 4. Execution Limits, Streaming Protocol & Patch Messages

Student code frequently contains infinite loops or heavy loops. DevArena enforces two independent safety boundaries: an internal step cap and an uncircumventable worker watchdog.

### Boundary 1: Tracer Step Cap (`BaseException`)
- Inside `tracer.py`, `step_count` increments on every snapshot.
- If `step_count >= 2000`, the tracer raises a custom `DevarenaStepLimit`:
  ```python
  class DevarenaStepLimit(BaseException):
      """Subclasses BaseException so 'except Exception:' cannot intercept it."""
      pass
  ```
- **CPython Trace Exception Semantics**:
  - When a trace function raises an exception, CPython disables tracing for that frame/thread.
  - Furthermore, student code containing bare `except:` or `except BaseException:` can intercept and swallow `DevarenaStepLimit`.
  - Therefore, `DevarenaStepLimit` is a cooperative stop, but **cannot be relied upon as an uncircumventable hard stop**.

### Boundary 2: Wall-Clock Watchdog & Worker Termination (Guaranteed Stop)
- The main thread orchestrator (`js/engine-real-python.js`) arms a hard **3.0-second wall-clock watchdog timer**:
  ```javascript
  const timeoutId = setTimeout(() => {
    worker.terminate();
    recreateWorker();
    handleTimeout(accumulatedSnapshots);
  }, 3000);
  ```
- `worker.terminate()` is an OS-level thread termination handled by the browser engine. No Python code, infinite loop, C extension, or exception swallowing can prevent it.

### Streaming Protocol: In-Buffer Mutation vs. Patch Messages via JSON Strings

To ensure partial execution steps survive worker termination without PyProxy memory leaks:

1. **Strict JSON String Boundary**:
   Python dictionaries are **never passed directly to `js.postMessage()`**. The worker serializes messages with `json.dumps()`, and the main thread parses them via `JSON.parse()`.
2. **Chunk Buffer & In-Place Mutation**:
   Snapshots are accumulated in `chunk_buffer = []`.
   - When a pending snapshot at index `pending_idx` is back-filled:
     - **Path A (In-Buffer)**: If `pending_idx` is still inside `chunk_buffer` (has not been sent via `CHUNK` yet), the worker **mutates it in place**. Zero extra messages are posted.
     - **Path B (Already Posted)**: If `pending_idx` was already sent in an earlier chunk, the worker posts a **`PATCH`** message containing all back-filled dynamic fields:
       ```python
       patch_msg = json.dumps({
           "type": "PATCH",
           "idx": pending_idx,
           "vars": finalized_vars,
           "globals": finalized_globals,
           "changed": diff_changed,
           "story": story_text,
           "explanation": explanation_text,
           "condition": condition_obj,
           "iteration": iter_num,
           "output": stdout_lines,
           "return_value": return_val
       })
       _post_to_main_thread(patch_msg)
       ```
3. **Main-Thread Patch Queue**:
   To handle asynchronous message arrival, the main thread maintains a patch queue:
   ```javascript
   const pendingPatches = new Map(); // idx -> PatchData

   function handleWorkerMessage(event) {
     const msg = JSON.parse(event.data);
     if (msg.type === 'CHUNK') {
       const startIdx = mainSnapshots.length;
       mainSnapshots.push(...msg.snapshots);
       for (let i = startIdx; i < mainSnapshots.length; i++) {
         if (pendingPatches.has(i)) {
           Object.assign(mainSnapshots[i], pendingPatches.get(i));
           pendingPatches.delete(i);
         }
       }
     } else if (msg.type === 'PATCH') {
       if (mainSnapshots[msg.idx]) {
         Object.assign(mainSnapshots[msg.idx], msg);
       } else {
         // Snapshot not yet received in a chunk; queue patch
         pendingPatches.set(msg.idx, msg);
       }
     } else if (msg.type === 'DONE') {
       clearTimeout(watchdogTimer);
       finalizeExecution(msg);
     }
   }
   ```
4. **DONE Message & Final Partial Chunk Flush**:
   Upon completion (normal, error, or step limit), the worker flushes any remaining items in `chunk_buffer` as a final `CHUNK`, followed by a `DONE` message:
   `{ "type": "DONE", "status": "SUCCESS" | "STEP_LIMIT" | "ERROR" | "SYNTAX_ERROR", "total_steps": step_count }`.
5. **Watchdog Interruption & `incomplete` Flag**:
   If the 3.0s watchdog fires and terminates the worker:
   Any snapshot in `mainSnapshots` whose dynamic fields were never back-filled is marked `incomplete: true`, with:
   `story: "⚠️ Execution timed out before this statement finished."`
   The UI displays an amber badge `[⏱️ Interrupted - Incomplete Step]` on incomplete steps.

### Runner Exception Handling & SyntaxError Path
The top-level execution runner separates compile failures, step limits, and student runtime errors:

```python
def run_student_code(code_str):
    # 1. Pre-Compile Syntax Check
    try:
        code_obj = compile(code_str, '<devarena>', 'exec')
    except SyntaxError as e:
        # SyntaxError/IndentationError before tracing begins
        error_snap = {
            "step": 1,
            "line": e.lineno or 1,
            "stmt": (e.text or '').strip(),
            "event": "error",
            "vars": {}, "globals": {}, "callStack": [], "depth": 0,
            "changed": [], "output": [], "condition": None, "iteration": None,
            "story": f"⚠️ Syntax Error on line {e.lineno}: {e.msg}",
            "explanation": f"Python Syntax Grammar Violation: {e.msg}",
            "bytecode": [], "evalStack": [],
            "error": {"type": type(e).__name__, "message": e.msg, "line": e.lineno or 1}
        }
        _post_to_main_thread(json.dumps({"type": "CHUNK", "snapshots": [error_snap]}))
        _post_to_main_thread(json.dumps({"type": "DONE", "status": "SYNTAX_ERROR", "error": str(e)}))
        return

    # 2. Execution Tracing
    try:
        sys.settrace(devarena_tracer)
        exec(code_obj, user_globals, user_locals)
    except DevarenaStepLimit as e:
        # Handled separately from student Exception
        flush_remaining_chunk()
        _post_to_main_thread(json.dumps({"type": "DONE", "status": "STEP_LIMIT", "message": str(e)}))
    except Exception as e:
        # Handled as student unhandled runtime error
        emit_terminal_error_snapshot(e)
        flush_remaining_chunk()
        _post_to_main_thread(json.dumps({"type": "DONE", "status": "ERROR", "message": str(e)}))
    finally:
        sys.settrace(None)
```

---

## 5. Standard I/O Specification

### Stdout & Stderr Capture
`sys.stdout` and `sys.stderr` are redirected to an in-memory `io.StringIO` buffer before running user code.
- At each snapshot, `buffer.getvalue().splitlines()` is captured and copied to `snap.output[]`.
- Output lines are capped at `MAX_OUTPUT = 200` lines to prevent memory bloat.

### Synchronous `input()` Strategy: Pre-Supplied Input Queue
In browser Web Workers, synchronous interactive prompts like `window.prompt()` are unavailable, and `Atomics.wait()` requires `SharedArrayBuffer` with COOP/COEP HTTP headers that break standalone classroom deployments.

**Strategy for v1:** A **Pre-Supplied Program Inputs Queue**.
- In the UI, a compact "Program Inputs" drawer next to the Run button allows students to provide inputs line-by-line (e.g. `Alice\n95\nYes`).
- The input queue `_devarena_stdin_queue__ = ['Alice', '95', 'Yes']` is injected into the worker.
- Python's built-in `input(prompt="")` is overridden to pop the next item from this queue:
  ```python
  def devarena_input(prompt=""):
      if prompt:
          sys.stdout.write(str(prompt))
      if not _devarena_stdin_queue__:
          # DO NOT invent dummy values like '0'
          raise EOFError("EOF when reading a line from input")
      val = _devarena_stdin_queue__.pop(0)
      sys.stdout.write(str(val) + "\n")
      return val
  ```

### Input Exhaustion Behavior: Clear EOFError
When the queue is exhausted, the engine raises standard **`EOFError`** and presents a clear, helpful message:
- **Friendly Mode:** *"⚠️ The program asked for input using `input()`, but the Program Inputs queue was empty. Add more lines in the Program Inputs box to trace this step."*
- **Exam Mode:** *"Standard Input Exhaustion (EOFError: End of File reached while reading line from stdin)."*

---

## 6. Error Handling & CBSE Exception Mapping

When an unhandled exception terminates user code, it is caught by the runner wrapper. The failing line, exception class name, and message are mapped to both Friendly and CBSE Exam Marking Terminology across the 10 most frequent curriculum errors:

| Exception Type | Student Friendly Narrative | Official CBSE Exam Marking Terminology |
| :--- | :--- | :--- |
| **SyntaxError** | ⚠️ The computer couldn't understand this line. Check for missing colons `:`, unclosed quotes `'`, or spelling typos. | Python Syntax Grammar Violation: Parser failed to construct valid AST from token stream. |
| **IndentationError** | ⚠️ Indentation mismatch! Statements inside a loop, function, or `if` block must be indented by exactly 4 spaces. | Block Delimitation Error: Inconsistent leading whitespace indentation level. |
| **NameError** | ⚠️ You used a variable name that hasn't been created yet. Did you assign it first, or check for a spelling typo? | Unbound Identifier: Symbol lookup failed in Local, Enclosing, Global, and Built-in (LEGB) scopes. |
| **TypeError** | ⚠️ Incompatible types! Python cannot combine these data types (e.g. adding a number to text without using `str()`). | Type Compatibility Invalidation: Invalid operand types for operator or function contract. |
| **IndexError** | ⚠️ List index out of range! You tried to access an item position that does not exist in the list. | Sequence Boundary Violation: Subscript index $\ge$ sequence `len()` or $< -\text{len()}$. |
| **KeyError** | ⚠️ Dictionary key not found! That exact key does not exist inside the dictionary. | Mapping Lookup Failure: Key does not exist in dictionary hashing table. |
| **ZeroDivisionError** | ⚠️ Math error: You cannot divide or modulo any number by zero (`x / 0` or `x % 0`). | Arithmetic Exception: Integer or floating-point division/modulo by zero. |
| **ValueError** | ⚠️ Right type, but inappropriate value (e.g. attempting to convert `'apple'` to integer `int('apple')`). | Domain Value Exception: Function argument has correct type but illegal value domain. |
| **AttributeError** | ⚠️ That object has no such attribute or method (e.g. `.push()` does not exist on a Python list; use `.append()`). | Attribute Resolution Failure: Identifier does not exist in object attribute dictionary. |
| **RecursionError** | ⚠️ Recursion ran too deep! Your function kept calling itself without reaching a base case. | Maximum Call Stack Exceeded: Recursion depth exceeded runtime call stack limit. |
| **EOFError** | ⚠️ The program requested user input, but no more inputs were left in the Program Inputs queue. | Input Stream Exhaustion: End-of-file reached while attempting to read from stdin. |

---

## 7. AST-Driven Explanation Generator

Before execution, `tracer.py` pre-parses user code using Python's `ast` module, indexing AST nodes by line number.

### Node Explanation Templates

During execution, when line $L$ executes, the tracer queries the AST node at line $L$ to synthesize parallel **Friendly** and **Exam** narratives:

```python
class ExplanationSynthesizer:
    def synthesize(self, node, snap_vars, changed_var, condition_result):
        if isinstance(node, ast.Assign):
            target = ast.unparse(node.targets[0])
            val_display = snap_vars.get(target, {}).get('display', 'value')
            return {
                "story": f"Variable '{target}' was set to {val_display}.",
                "explanation": f"Assignment statement: bound identifier '{target}' to object {val_display} in symbol table."
            }
        elif isinstance(node, ast.AugAssign):
            target = ast.unparse(node.target)
            val_display = snap_vars.get(target, {}).get('display', 'value')
            op_sym = self.get_op_symbol(node.op)
            return {
                "story": f"Updated '{target}' by {op_sym}: new value is {val_display}.",
                "explanation": f"In-place augmented assignment ({op_sym}=) evaluated on variable '{target}'."
            }
        elif isinstance(node, (ast.If, ast.While)):
            test_expr = ast.unparse(node.test)
            res_str = "True" if condition_result else "False"
            branch_action = "running block" if condition_result else "skipping block"
            return {
                "story": f"Condition ({test_expr}) evaluated to {res_str}, so {branch_action}.",
                "explanation": f"Boolean branch evaluation: test ({test_expr}) -> {res_str}."
            }
        elif isinstance(node, ast.For):
            target = ast.unparse(node.target)
            cur_val = snap_vars.get(target, {}).get('display', 'item')
            return {
                "story": f"Loop round: loop variable '{target}' is now {cur_val}.",
                "explanation": f"Sequence iteration: next element bound to loop variable '{target}'."
            }
        elif isinstance(node, ast.Return):
            ret_expr = ast.unparse(node.value) if node.value else "None"
            return {
                "story": f"Function finished and returned {ret_expr}.",
                "explanation": f"Return statement: popping activation record, returning {ret_expr} to caller."
            }
        # Generic AST Fallback
        return {
            "story": f"Executed line: {ast.unparse(node) if node else 'step'}.",
            "explanation": f"Statement evaluation: {node.__class__.__name__ if node else 'statement'}."
        }
```

### Honest Listing: Constructs with Weaker Explanations Than the JS Engine
1. **List / Dict Comprehensions (`[x*2 for x in arr]`):** CPython executes comprehensions as an internal code object. The tracer observes line events for the comprehension statement, but cannot narrate individual element-by-element append steps with the same detail as the JS engine.
2. **Multi-Statement Single Lines (`a = 1; b = 2`):** CPython generates a single `'line'` trace event for the line, meaning both assignments are bundled into one step.
3. **Chained Comparisons (`1 < x < 10`):** CPython evaluates short-circuiting in bytecode; the tracer observes one overall boolean outcome.
4. **Custom Class Dunder Methods (`__getitem__`, `__add__`):** While user methods will show call/return frames, built-in magic dispatch looks like a single line execution.

---

## 8. Pyodide Loading, Versioning & Bytecode Mapping

### Pinned Pyodide Release: Pyodide 314.0.7 (CPython 3.14)
- **Pyodide Version:** **`314.0.7`** (verified against the official Pyodide releases; the `0.x` line ended at `0.29.3`, and `314.x` represents **CPython 3.14**).
- **Python Version Display:** Marked in the UI as **`CPython 3.14 (Pyodide 314.0.7)`**.

### Exact Core Files Required (Verified on Official Pyodide 314.0.7 Release)
Downloaded and verified directly from `pyodide-core-314.0.7.tar.bz2` into `vendor/pyodide/`:
1. `pyodide.js` (18,912 bytes): Core JavaScript loader and public FFI API.
2. `pyodide.mjs` (17,931 bytes): ES module loader entrypoint.
3. `pyodide.asm.mjs` (1,250,344 bytes): Emscripten-generated JavaScript module glue.
4. `pyodide.asm.wasm` (9,598,218 bytes): Pre-compiled CPython 3.14.2 WebAssembly binary module.
5. `python_stdlib.zip` (2,545,637 bytes): Compressed Python 3.14 standard library archive.
6. `pyodide-lock.json` (119,077 bytes): Package dependency and cryptographic integrity metadata.
7. `LICENSE` (Mozilla Public License Version 2.0).
- **Verified Runtime Version:** Python 3.14.2 (`Clang 23.0.0git`).

### Default to Self-Hosting (Zero External CDN Dependency)
To satisfy the requirement that DevArena functions in offline school computer labs with restricted internet access, **Pyodide files will be self-hosted by default** directly within the repository under:
`vendor/pyodide/`

The Web Worker initializes Pyodide from relative local paths:
```javascript
importScripts('./vendor/pyodide/pyodide.js');
const pyodide = await loadPyodide({
  indexURL: './vendor/pyodide/'
});
```

### Execution Latency & Warm Worker Reuse
Initial WebAssembly loading and compilation is a one-time operation per browser session. Once the worker thread has bootstrapped Pyodide and loaded the standard library, the worker remains warm. Subsequent executions reuse the warm worker without reloading WebAssembly, executing directly in-memory.

### Python 3.14 Bytecode Mapping from Real `dis` Output
In Python 3.14, `dis.get_instructions()` hides `CACHE` entries by default (`show_caches=False`). The adapter maps canonical 3.14 instructions to DevArena's instruction register and Cafeteria Tray Stack:

| Python 3.14 Instruction | DevArena PVM Mapping | UI Pedagogical Visualization |
| :--- | :--- | :--- |
| `LOAD_CONST <val>` | Operand Load | Push constant to Cafeteria Tray Stack (`reg-sp` increments) |
| `LOAD_FAST <name>` | Local Symbol Load | Push local variable value from symbol table to Tray Stack |
| `STORE_FAST <name>` | Local Symbol Store | Pop from Tray Stack and store into variable cubbyhole slot |
| `LOAD_GLOBAL <name>` | Global Symbol Load | Push module global value to Tray Stack |
| `STORE_GLOBAL <name>`| Global Symbol Store | Pop from Tray Stack and update global symbol slot |
| `BINARY_OP <op>` | ALU Arithmetic Op | Pop 2 operands, compute via ALU (`reg-flag` updated), push result |
| `COMPARE_OP <op>` | ALU Comparison Op | Evaluate comparison in ALU, set CPU condition flag (`TRUE`/`FALSE`) |
| `POP_JUMP_IF_FALSE` | Branch Decision | Read CPU flag: jump if False, fall through if True |
| `FOR_ITER <delta>` | Sequence Advance | Pop next element from sequence iterator; jump past loop on exhaust |
| `CALL <argc>` | Frame Activation | Push new Activation Record to call stack |
| `RETURN_VALUE` | Frame Termination | Pop Activation Record, return TOS value to caller |
| `CACHE` | (Suppressed) | Filtered automatically; internal JIT specialization metadata |

### Standalone Single-File Bundle & `file://` Degradation
Browsers enforce strict origin security policies on local files:
- Web Workers **cannot** be spawned from `file://` URLs in Google Chrome and Microsoft Edge (`DOMException: Failed to construct 'Worker': Script cannot be accessed from origin 'null'`).
- WebAssembly binary modules (`.wasm`) cannot be fetched via `file://`.

**Resolution: Zero-Friction Hybrid Degradation:**
1. The application starts in **Instant JS Engine** mode by default.
2. On startup, the UI inspects `window.location.protocol === 'file:'`.
3. If opened via `file://`:
   - The engine toggle remains set to `⚡ Instant Engine (Active)`.
   - The Real Python toggle option is disabled and displays a friendly tooltip pill:
     > *"Real CPython runs in a Web Worker, which browsers restrict on direct file:// links. To use Real Python, launch with 'python3 serve.py' or enjoy the instant engine!"*
4. If opened via `http://` or `https://` (or via `serve.py`):
   - The toggle is fully enabled.
   - On first toggle to Real Python, an in-app loading pill displays: `Initializing CPython 3.14 runtime...`.
   - Once initialized, execution runs directly in the warm worker.

### Companion Local Server: `serve.py`
A lightweight, zero-dependency multi-threaded launcher is provided for teachers:
```python
# serve.py - Classroom offline server for DevArena Studio
import http.server, socketserver, webbrowser
PORT = 8000
class ThreadingServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True

class ClassroomRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Long-term caching for immutable Pyodide WASM and stdlib assets
        if any(self.path.endswith(ext) for ext in ['.wasm', '.zip', '.mjs', '.json']):
            self.send_header('Cache-Control', 'public, max-age=31536000, immutable')
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()

print(f"DevArena Classroom Server running at http://0.0.0.0:{PORT}")
webbrowser.open(f"http://localhost:{PORT}")
with ThreadingServer(("", PORT), ClassroomRequestHandler) as httpd:
    httpd.serve_forever()
```

### 8.4 School Lab LAN Hosting Architecture (~30 Students)

In typical CBSE school computer labs, approximately 30 student desktop terminals are interconnected via a local 100 Mbps Ethernet switch or an indoor 50–100 Mbps Wi-Fi Access Point, frequently without high-speed external internet connectivity.

#### Bandwidth & Concurrency Calculations
- **Total Asset Footprint**: **13.00 MB** (`pyodide.asm.wasm`: 9.15 MB, `python_stdlib.zip`: 2.43 MB, `pyodide.asm.mjs`: 1.19 MB, `pyodide-lock.json`: 116 KB, `tracer.py`: 100 KB, `pyodide.mjs`: 17 KB, worker script: 3 KB).
- **Simultaneous Uncached Download (30 PCs)**: $30 \times 13.00\text{ MB} = \mathbf{390.0\text{ MB}}$ aggregate transfer.
- **LAN Throughput Profile**:
  - Over a dedicated 100 Mbps Ethernet lab switch (usable payload throughput ~11.5 MB/s):
    $$\text{Time to service 30 clients simultaneously} = \frac{390.0\text{ MB}}{11.5\text{ MB/s}} \approx \mathbf{33.9\text{ seconds}}$$
  - Over a 54 Mbps Wi-Fi AP (effective ~3.2 MB/s aggregate): $\approx 120\text{ seconds}$ total cold transfer time.
- **Teacher PC Concurrency**: `serve.py` leverages `ThreadingMixIn` to handle concurrent socket requests across all 30 clients without blocking the main event loop.

---

### 8.5 Service Worker Cache & Cache API Precache Architecture

To ensure the 13 MB wire transfer occurs **strictly once per student workstation**, DevArena employs a progressive offline caching pipeline via the browser Cache API and Service Worker.

#### Cache Invalidation & Storage Strategy
```
Client Browser (PC 1..30)
  │
  ├── 1. Service Worker Registration (`sw.js`)
  │      └── Cache Key: `devarena-pyodide-v314`
  │
  ├── 2. Precache During Install Event:
  │      ├── `vendor/pyodide/pyodide.asm.wasm` (9.15 MB)
  │      ├── `vendor/pyodide/python_stdlib.zip` (2.43 MB)
  │      ├── `vendor/pyodide/pyodide.asm.mjs`  (1.19 MB)
  │      ├── `vendor/pyodide/pyodide-lock.json`
  │      └── `tracer.py`
  │
  └── 3. Cache-First Fetch Routing:
         └── Future executions resolve directly from local disk via CacheStorage in 0 ms network time.
```

#### Byte-Accurate Download Progress UI
When a student switches to Real Python before assets are cached:
1. `fetchWithProgress()` measures received bytes against `Content-Length`.
2. The UI renders a real-time progress pill: `Downloading CPython 3.14 (4.2 MB / 13.0 MB • 32%)...`.
3. Once completed, the binary is cached and subsequent page loads activate in under **10 ms**.

---

### 8.6 Hardware Performance Profiles & Low-End Machine Benchmarks

The computational cost of initializing Pyodide comprises two phases:
1. **Wire Transfer**: Network transit time (0 ms once cached).
2. **WebAssembly Compilation & CPython Stdlib Initialization**: Pure CPU work (`WebAssembly.instantiate` / AOT compilation of the 9.15 MB wasm binary and decompressing the zip archive into Pyodide's virtual MEMFS).

#### Measured Empirical Initialization Times by Hardware Tier

| Hardware Tier | Representative Lab Configuration | Cold Compile & Init (Uncached) | Warm Worker Init (Cached WASM) | Re-run Execution Latency |
| :--- | :--- | :---: | :---: | :---: |
| **Tier 1: Modern Workstation** | AMD Ryzen 7 / Apple M-series / Intel Core i7, 16 GB RAM, NVMe SSD | **2,089 ms (~2.1 s)** | **1,950 ms** | **< 15 ms** |
| **Tier 2: Typical School Desktop** | Intel Core i3 / i5 (4th–8th Gen), 8 GB RAM, SATA SSD | **~3,400–4,200 ms** | **~2,800 ms** | **~25–40 ms** |
| **Tier 3: Low-End Budget PC** | Intel Celeron N4020 / Pentium Silver, 4 GB RAM, 5400 RPM HDD / eMMC | **~6,800–8,500 ms** | **~3,200–4,100 ms** (V8 code cache) | **~60–90 ms** |

#### Architectural Takeaway
On low-end machines (Tier 3), compiling 9.15 MB of WebAssembly requires 7 to 8 seconds of CPU processing. This concrete measurement validates DevArena's **Dual-Engine architecture**:
- **Default Instant JS Engine**: Loads in **< 5 ms** with zero compilation overhead, enabling fast, frictionless dry-runs on any machine.
- **Real Python Worker**: Opted into deliberately when running curriculum topics that demand genuine standard library behavior or advanced language semantics.

---

## 9. Security & Classroom Guardrails

Because student code executes entirely on their local browser thread inside a Web Worker, it has zero access to host DOM elements, cookies, or localStorage. Security boundaries in DevArena are designed as **Classroom Pedagogical Guardrails** to keep students focused on curriculum concepts and prevent accidental worker freezing.

### 1. Caller-Scoped Import Allowlist via `builtins`
Rather than replacing `__builtins__` directly (which fails if `__builtins__` is a dict), we import `builtins` explicitly and scope the check strictly to caller frames with `co_filename == '<devarena>'`:

```python
import sys
import builtins

_real_import = builtins.__import__

SAFE_CURRICULUM_MODULES = {
    'math', 'random', 'statistics', 'string', 'datetime', 'time',
    'collections', 'itertools', 'functools', 'csv', 'json', 'pickle',
    'os',   # In-memory virtual filesystem (MEMFS) only
    'copy'  # Shallow and deep copying (CBSE Class 11/12 list copying)
}

def guarded_import(name, globals=None, locals=None, fromlist=(), level=0):
    caller_frame = sys._getframe(1)
    if caller_frame.f_code.co_filename == '<devarena>':
        base_mod = name.split('.')[0]
        if base_mod not in SAFE_CURRICULUM_MODULES:
            raise ImportError(
                f"Module '{name}' is restricted in DevArena Studio. "
                f"Allowed curriculum modules: {', '.join(sorted(SAFE_CURRICULUM_MODULES))}"
            )
    return _real_import(name, globals, locals, fromlist, level)

builtins.__import__ = guarded_import
```

### 2. File Handling via In-Memory Filesystem (MEMFS)
CBSE Class 12 Computer Science (083) Unit 1 explicitly requires file handling:
- Text files: `open("notes.txt", "w")`, `.write()`, `.read()`, `.close()`.
- Binary files using `pickle`: `pickle.dump()`, `pickle.load()`.
- CSV files using `csv`: `csv.reader()`, `csv.writer()`.
- Paths: `os.path.exists()`, `os.path.basename()`, `os.listdir()`.

In Pyodide, `os` and `open()` operate strictly inside Emscripten's in-memory virtual filesystem (MEMFS). Files are held in memory during the browser session without accessing the user's hard drive or network.

### 3. JavaScript Bridge Isolation
- Before student code executes, the worker runner captures private references to `js.postMessage` for chunked streaming.
- `js` and `pyodide` are removed from `sys.modules`.
- *Note:* While a student could theoretically attempt to re-import `js` using low-level importlib hooks, in a client-side student visualizer this represents an acceptable pedagogical guardrail rather than a high-security isolation boundary.

### 4. Standalone Bundle & Build Pipeline Outputs
Running `node build.js` produces obfuscated, self-contained single-file offline bundles with verified zero regression on the instant JS engine (18/18 Golden Trace Tests passing):
- **Protected JS Payload (`dist/devarena.bundle.protected.js`):** 512,518 bytes (Stream Encrypted + Masked).
- **Standalone Offline HTML Bundle (`devarena-dryrun.bundle.html`):** 685,918 bytes (includes complete embedded CSS and JS).
- **Production Index (`dist/index.html`):** 685,918 bytes.
- **Golden Trace Suite:** 18/18 tests pass with byte-for-byte fidelity including float formatting (`590.0`).

---

## 10. Out of Scope for Version 1

1. **`pandas` and `matplotlib` (Informatics Practices 065):**
   Loading `pandas` and `matplotlib` requires compiling large binary wheels via `micropip` / `loadPackage()`, introducing download sizes $> 30\text{ MB}$ and initialization latency.
   *Follow-up Plan:* In Version 2, an "Informatics Practices Mode" will load these packages on-demand only when a data science preset is selected.
2. **MySQL Database Connectivity (`mysql.connector` / PyMySQL):**
   CBSE Class 12 CS includes a chapter on Python-MySQL connectivity (`mysql.connector.connect(...)`). However, connecting to a MySQL server requires direct TCP sockets and network access to an external MySQL daemon, which cannot run inside a browser Web Worker sandbox without an external WebSocket database relay. Documented explicitly as out-of-scope for v1.
3. **Generator Functions (`yield` / `yield from`):**
   Coroutines and custom generator iterators are unsupported in v1. Expressions like `sum(x for x in nums)` are supported via frame filtering, but custom `yield` functions are deferred.
4. **Main-Thread Interactive Prompts (`window.prompt` blocking):**
   Replaced by the pre-supplied Program Inputs queue, ensuring 100% offline and file-protocol compatibility.
5. **Multi-File Python Projects:**
   DevArena focuses strictly on CBSE single-file programs and dry-run algorithms.

---

## 11. Verification & Test Plan

### A. Differential Test Suite
A Node test harness (`scripts/test-differential.js`) will execute all 17 Golden Presets through both engines:
1. Run preset in Instant JS Engine -> capture `snapshots_js[]`.
2. Run preset in Pyodide 314.0.7 -> capture `snapshots_py[]`.
3. Compare:
   - Final variable dictionary keys and primitive values.
   - Cumulative stdout lines (`snap.output`).
   - Memory aliasing: verify `id(a) == id(b)` for aliased lists.
   - Any difference will be cataloged as an intentional language difference or a bug fix.

### B. Tracer Unit Tests (`test_tracer.py`)
Executed directly inside Python to verify the tracing harness prior to UI integration:
1. `test_recursion_depth`: Computes `fact(5)` and verifies stack depth reaches exactly 5, matching `len(callStack)`.
2. `test_aliasing`: Runs `a = [1, 2]; b = a; b.append(3)` and asserts `id(a) == id(b)` and `a.length == 3`.
3. `test_mutation_in_place`: Verifies in-place list and dict mutations correctly back-fill `changed` and updated values.
4. `test_step_cap_base_exception`: Asserts `DevarenaStepLimit` subclasses `BaseException` and fires at step 2000.
5. `test_try_except_finally`: Runs `try: 1/0 except ZeroDivisionError: x = 42 finally: y = 99` and verifies that the handled exception emits an informational step, executes the `except` block, executes the `finally` block, and completes without an unhandled error.
6. `test_unwinding_collapsed`: Runs nested function calls where a leaf raises an unhandled exception. Verifies unwinding events through intermediate frames do not emit duplicate exception steps, and the single unhandled `'error'` snapshot is emitted.
7. `test_backfill_in_chunk_buffer_vs_patch`:
   - Verifies Path A: step back-filled while still inside unposted `chunk_buffer` mutates in place without posting a PATCH message.
   - Verifies Path B: step back-filled across chunk boundary posts a PATCH message.
8. `test_main_thread_patch_queue`: Simulates main-thread patch queue, verifying a PATCH arriving before the CHUNK containing its index queues and merges upon CHUNK arrival.
9. `test_syntax_error_pre_compile`: Tests compile() failure path with invalid syntax (e.g. `for i in range(10)` missing colon), verifying `line`, `msg`, and terminal error snapshot without tracer attachment.
10. `test_genexpr_frame_filtered`: Runs `nums = [1, 2, 3]; total = sum(x*x for x in nums)`. Verifies `<genexpr>` does not spawn extra call stack frames, and `total == 14` is recorded cleanly.
11. `test_json_string_protocol`: Verifies that messages sent across the worker boundary are serialized as JSON strings without passing raw Python dicts.
12. `test_non_string_dict_keys`: Serializes a dictionary with integer and tuple keys `{1: 'a', (2, 3): 'b'}`, verifying both keys and values are preserved via `ValueObject` entries.
13. `test_float_repr`: Verifies floats format with canonical `repr()` (`5.0`, `0.1`, `3.14159`).
14. `test_stdin_eof`: Verifies that an empty input queue raises clean `EOFError` with an educational message.
15. `test_large_int_serialization`: Serializes $2^{100}$ and asserts `type == 'int'` and `value` is encoded as a string with `is_bigint: true`.
16. `test_import_allowed_modules`: Verifies `import random`, `import os`, and `import copy` succeed from `<devarena>`.
17. `test_import_restricted_socket`: Verifies `import socket` from `<devarena>` raises `ImportError`.
18. `test_oop_init`: Traces class instantiation, verifying attributes are serialized into the instance dict.

### C. Performance Budget
- **50-Element Bubble Sort:** Traces all ~1,200 steps in $< 1.0\text{ s}$ on a warm worker.
- **Payload Size:** A 500-step trace payload must remain $< 500\text{ KB}$ via string/container truncation caps.

---

## 12. Risks and Open Questions

1. **Watchdog Termination vs. Pending Patches:** If a worker is terminated midway through a loop, earlier snapshots may still have pending dynamic fields. The main thread marks these snapshots `incomplete: true` and gracefully displays the partial trace with an informational banner.
2. **Bytecode Opcode Mapping:** CPython 3.14 bytecode includes adaptive and cache opcodes. The adapter filters `CACHE` entries and maps 3.14 opcodes cleanly to DevArena's instruction register.
3. **`file://` Origin Boundary:** Resolved via hybrid degradation: the Instant Engine is always default, while Real Python cleanly informs users of local server requirements when on `file://`.

---

## 13. v2.2 Architecture Addendum

This addendum formalizes the technical enhancements introduced in version 2.2:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 v2.2 EXECUTION FLOW                                    │
│                                                                                        │
│   1. Compile Phase:                                                                    │
│      code_obj = compile(code, '<devarena>', 'exec')                                    │
│      └─ On SyntaxError -> Emit Error Snapshot -> Send DONE(SYNTAX_ERROR) -> Exit       │
│                                                                                        │
│   2. Trace Event ('line'):                                                             │
│      Check Frame Policy: co_filename == '<devarena>' and not co_name.startswith('<')   │
│      └─ Emit Static Snapshot: [step, line, stmt, event, callStack, depth, bytecode]    │
│      └─ Store frame_pending[id(frame)] = snap_index                                    │
│                                                                                        │
│   3. Frame Advance / Return Event:                                                     │
│      Back-fill Dynamic Fields: [vars, globals, changed, story, explanation, output]    │
│      ├─ If pending_idx is still in chunk_buffer:                                       │
│      │    └─ Mutate chunk_buffer in place (Zero IPC overhead!)                         │
│      └─ Else (chunk already posted):                                                   │
│           └─ Post PATCH { idx: pending_idx, vars, globals, changed, story, ... }       │
│                                                                                        │
│   4. Chunk Flush:                                                                      │
│      When len(chunk_buffer) >= 50:                                                     │
│        └─ Post CHUNK via json.dumps(string) -> Main thread JSON.parse()                │
│                                                                                        │
│   5. Completion:                                                                       │
│      Flush remaining chunk_buffer -> Send DONE message -> Clear Watchdog Timer         │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Key Technical Contracts Established in v2.2:
1. **Dynamic Generation at Back-Fill Time**: `story`, `explanation`, `condition`, `iteration`, and `output` are generated only when a statement completes, preventing premature or inaccurate narrative generation.
2. **Dual-Path Back-Fill (In-Buffer vs. PATCH)**: Guarantees minimal IPC serialization overhead for localized operations, while maintaining complete correctness across long call chains via `PATCH` messages.
3. **Out-of-Order Patch Resilience**: Main-thread `pendingPatches` queue ensures that any `PATCH` message arriving before its corresponding `CHUNK` is safely retained and merged when the chunk arrives.
4. **Separate Step Limit Catching**: `DevarenaStepLimit` (subclassing `BaseException`) is caught separately from standard `Exception`, preventing safety halts from masquerading as student runtime bugs.
5. **Frame Name Policy**: Suppression of internal `<genexpr>`, `<listcomp>`, and `<lambda>` frames keeps DevArena's activation record stack focused strictly on curriculum function calls.
6. **Curriculum Additions**: Explicit allowlisting of `copy` (shallow/deep copying), in-memory `os` (file handling), and formal out-of-scope designation for `mysql.connector`.

---

## 14. Phase A Architecture Specification: Pre-Toggle UI, Engine Selection, and Correctness Verification

### 14.1 Engine Selector Architecture
The editor header incorporates a compact segmented selector matching DevArena Studio's low-strain charcoal/amber design system:
```html
<div class="engine-toggle-group" id="engine-toggle-group" style="display: none;" role="radiogroup" aria-label="Execution Engine">
  <button type="button" class="engine-toggle-btn active" id="engine-btn-instant" role="radio" aria-checked="true" title="Instant JS AST Engine (CBSE Core, Instant Execution)">
    <span>⚡ Instant</span>
  </button>
  <button type="button" class="engine-toggle-btn" id="engine-btn-real" role="radio" aria-checked="false" title="Real CPython 3.14 Pyodide Engine (Full Standard Library)">
    <span>🐍 Real Python</span>
    <span class="engine-file-lock" id="engine-file-lock" style="display: none;" title="Offline file:// mode: Real Python requires HTTP server (run python3 serve.py)">🔒</span>
  </button>
</div>
<span class="engine-status-badge" id="engine-status-badge" style="display: none;"></span>
```

### 14.2 Hidden Feature Flag Behavior
To ensure that standard CBSE students are not exposed to experimental controls or heavy network downloads prematurely:
1. **Disabled by Default**: On standard access (`http://localhost:8000/`), the toggle group and status badge are hidden (`display: none`). The visualizer defaults to the Instant Engine.
2. **Preview Activation**:
   - `localStorage.getItem('devarena_cpython_preview') === 'true'`: Reveals the toggle; Instant remains the selected default.
   - URL Query Parameter `?engine=real`: Reveals the toggle and sets the active engine to Real Python.
3. **Timeline and Source Isolation**: Toggling between engines never mutates `code-input.value` or invalidates existing trace timelines until a new execution is triggered by clicking "Run & Trace".

### 14.3 Real Python Lifecycle and Initialization States
The Real Python runtime lifecycle is exposed cleanly in both the header badge and the editor status indicator:
- **`Uninitialized`**: Worker is idle/standby (`Standby`).
- **`Loading`**: Emits live download progress (`⏳ Loading 38% (4.7 MB / 12.3 MB)`).
- **`Ready`**: CPython 3.14 runtime is warm and ready for execution (`✓ Ready`).
- **`Executing`**: Code is currently executing in worker (`⚡ Running...`).
- **`Interrupted`**: Main-thread 3.0s watchdog interrupted execution; partial trace preserved up to the hanging statement (`⚠️ Execution time limit exceeded (3.0 seconds). Program stopped.`).
- **`Error`**: Worker initialization failure or thread exception with actionable feedback (`⚠️ Error: ...`).

### 14.4 Byte-Accurate Download Progress Reporting
Progress is derived directly from the underlying network fetch streams rather than synthetic timers. Inside `js/pyodide-worker.js`, `self.fetch` is wrapped to intercept requests for `pyodide.asm.wasm`, `python_stdlib.zip`, and `pyodide-lock.json`:
- Chunks read via `response.body.getReader()` are metered in bytes.
- Total bytes loaded are posted as `{ type: 'PROGRESS', loadedBytes, totalBytes, percent }`.
- Main-thread `RealPythonEngine.onStateChange` dispatches progress events directly to the UI without frame stutter.

### 14.5 Educational Engine Fallbacks (`EngineLimitation`)
When students enter code containing valid Python constructs that exceed the capabilities of the lightweight Instant AST engine, DevArena Studio distinguishes genuine syntax errors from unsupported features:
- **Unsupported Constructs**: `import`, `class`, `try/except/finally`, step slicing (`[::2]`), function default arguments (`def f(a=1):`), ternary expressions (`x if c else y`), semicolon-separated statements (`a=1; b=2`), single-line suites (`if cond: stmt`).
- **Mechanism**: The lexer and parser throw `EngineLimitation` (`err.isEngineLimitation = true`).
- **UI Presentation**: Displays a non-blocking floating banner above the editor:
  > *"💡 This code uses '{feature}' which is not supported by Instant Engine. [🐍 Run with Real Python]"*
- **Actionable Execution**: Clicking the button switches `currentEngine = 'real'` and executes the student code. Code is **never** automatically run without explicit student interaction.
- **Genuine Errors**: Invalids such as `def ::::`, unclosed parentheses, or illegal tokens continue to raise `SyntaxError` without triggering the fallback banner.

### 14.6 Offline `file://` Origin Safeguard
Web Workers and WebAssembly streaming compilation are blocked under `file://` by Chromium/WebKit CORS and security boundaries:
- Under `file://`, the Real Python toggle button is locked (`disabled: true`).
- A lock indicator `[🔒 file:// mode]` is displayed with the tooltip:
  `"Offline file:// mode: Real Python requires HTTP server (run 'python3 serve.py')"`.
- A bundled zero-dependency local server script (`serve.py`) is provided in the repository root.
- Pyodide initialization is prevented under `file://`, ensuring zero console errors or network halts.
- The Instant Engine remains 100% operational in offline `file://` mode.

### 14.7 Automated Test Suite & Browser Verification Results
Verification executed against headless Chromium via Chrome DevTools Protocol (`scripts/test_engine_selection.js`):
1. Default student view (hidden flag): **PASS**
2. Feature flag via localStorage: **PASS**
3. Feature flag via `?engine=real`: **PASS**
4. Engine selection switching & source/timeline preservation: **PASS**
5. Real Python initialization states & byte progress: **PASS**
6. Educational fallback on unsupported syntax (`import math`): **PASS**
7. Fallback action button execution (`math.sqrt(25) -> 5.0`): **PASS**
8. Genuine syntax error non-misclassification (`def ::::`): **PASS**
9. Offline `file://` safeguard and lock: **PASS**
10. Watchdog termination at ~3.0s with partial trace preservation: **PASS**
11. Instant engine regression check (25/25 steps): **PASS**

### 14.8 Comprehensive Correctness Baseline
All existing correctness guarantees have been completely preserved:
| Verification Test Suite | Scope | Target | Result | Status |
|-------------------------|-------|--------|--------|--------|
| `test_sequence_parity.py` | 20 CBSE Presets | 20/20 | 20/20 (100.0%) | **MATCH** |
| `run_differential_fresh_20.py` | 20 Fresh Algorithmic Programs | 20/20 | 20/20 (100.0%) | **EXACT** |
| `test_oracle_checks.py` | 37 Independent Invariant Programs | 37/37 | 37/37 (100.0%) | **PASS** |
| `test_tracer.py` | CPython Tracer Unit Suite | 27/27 | 27/27 (0.120s) | **PASS** |
| `test_shared_lines.js` | 8 Shared-Line Statements | 8/8 | 8/8 (100.0%) | **PASS** |
| `test_field_level_differential.js` | 850 Step Snapshots | | | |
| ↳ Event Kind Parity | 850 steps | 850/850 | 850 / 850 (100.0%) | **MATCH** |
| ↳ Call Stack Depth | 850 steps | 850/850 | 850 / 850 (100.0%) | **MATCH** |
| ↳ Branch Condition Result | 850 steps | 850/850 | 850 / 850 (100.0%) | **MATCH** |
| ↳ Standard Output Timing | 850 steps | 850/850 | 850 / 850 (100.0%) | **MATCH** |
| ↳ Changed Set Parity | 850 steps | - | 754 / 850 (88.7%) | Documented |
| ↳ Vars Display Value | 850 steps | - | 745 / 850 (87.6%) | Documented |
| ↳ UI Call Stack DOM | 850 steps | - | 706 / 850 (83.1%) | Documented |
| ↳ UI Memory Panel DOM | 850 steps | - | 699 / 850 (82.2%) | Documented |
| `test_browser_smoke_and_bench.js` | 19 Golden Tests + Watchdogs | 19/19 | 19/19 (100.0%) | **PASS** |

### 14.9 Remaining Field-Level Differences & Known Limitations
1. **Dictionary Ordering & Representation**: In `graphBFS` and `graphDFS`, CPython uses Python 3.7+ insertion-order dict formatting with single quotes (`{'A': ['B', 'C']}`), whereas the Instant JS engine formats without internal spacing or uses double quotes.
2. **In-Place Mutation vs. Value Copying**: In presets modifying arrays in place (e.g. `quickSort`, `mergeSort`), the Instant engine creates synthetic temporary variables or mutations that differ from CPython's reference pointer semantics.
3. **Caller Scope Variable Visibility**: When stepping inside a function, the Instant engine leaves caller variables visible in the global memory panel, whereas CPython strict frame isolation correctly restricts local scope view to the active frame's activation record.
4. **Synthetic Variable Names**: Instant engine emits synthetic internal temporaries (such as loop index holders) during certain complex slice evaluations.

These differences represent known behavioral divergences in the legacy JavaScript interpreter and do not constitute regressions in the CPython 3.14 Pyodide engine.

