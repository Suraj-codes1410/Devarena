# DevArena Studio: Modular Presets & Animation Architecture Audit

**Document:** `docs/audits/MODULAR-PRESETS-AUDIT.md`  
**Date:** 2026-10-31  
**Status:** Completed Baseline Audit (Phase 0)  
**Author:** Senior Software Architect & Engineering Pair  

---

## 1. Executive Summary

This audit establishes the baseline for decomposing the monolithic preset library and visualizer routines in DevArena Studio into an isolated, build-time-compiled architecture. 

Currently:
1. **Presets:** 26 curriculum presets are stored as raw multi-line JavaScript string literals inside a single 568-line file (`js/presets.js`).
2. **Visualizers & Animations:** 2,288 lines of code in `js/visualizer.js` mix the core playback engine (timeline scrubber, blackboard table, memory boxes, call stack) with 14 specialized algorithm and data structure visualizers (Bubble/Selection/Insertion/Quick/Merge Sort, Linear/Binary Search, Stack, Queue, 4 Graph variations, and Monotonic Stack).
3. **Build Pipeline:** `build.js` concatenates a hardcoded array of `JS_FILES` and `CSS_FILES`, tests AST execution of instant presets, executes 19 Golden Trace Tests in a mock Node environment, obfuscates the bundle, and outputs `dist/devarena.bundle.protected.js`, `devarena-dryrun.bundle.html`, and `dist/index.html`.

The target architecture will move all 26 presets into dedicated directories under `presets/<category>/<preset_name>/` featuring standalone `code.py`, `meta.json`, and (where custom animations exist) `animation.js`. A deterministic compiler script (`scripts/compile_presets.js`) will compile and validate these directories into the exact runtime registry contracts (`window.PRESETS` and animation registry) required by the client and test suites.

---

## 2. Test Baseline & Verification Status

Prior to making any changes, the existing repository verification commands were executed with the following results:

| Command | Status | Output / Findings |
| :--- | :--- | :--- |
| `node build.js` | **PASS (100%)** | 19/19 Golden Trace Tests passed on both raw and obfuscated payloads. All instant presets executed and verified without errors. Generated bundles: `devarena-dryrun.bundle.html` (699,905 bytes) and `dist/index.html` (699,905 bytes). |
| `node --experimental-websocket scripts/test_dry_run_interview_button.js` | **PASS (100%)** | Headless Chromium CDP verified: (1) Interview Question Next Greater Element dry-run loads 404 chars, sets status tag, switches to Story tab, executes 9 trace steps; (2) Case Study Metro Transit dry-run loads 865 chars, switches tab, executes 29 trace steps. |
| `node scripts/compile_presets.js` | **MISSING** | File does not exist yet (`ENOENT`), as expected prior to Phase 1/4 implementation. |

---

## 3. Current Preset Inventory (26 Presets)

The 26 presets defined in `js/presets.js`, referenced by `index.html` (chips & dropdown options) and `js/ui.js`:

| # | Preset ID (`key`) | Category | Title in UI | Engine | Custom Animation in `visualizer.js` |
|---|---|---|---|---|---|
| 1 | `baseTax` | `core` | Variables & Math | `instant` | None (Standard Blackboard / Memory Boxes) |
| 2 | `starPattern` | `core` | Star Pattern | `instant` | None (Standard Blackboard / Memory Boxes) |
| 3 | `nestedLoops` | `core` | Nested Loops (i, j) | `instant` | None (Standard Blackboard / Memory Boxes) |
| 4 | `ifElse` | `core` | If / Elif / Else | `instant` | None (Standard Blackboard / Memory Boxes) |
| 5 | `aliasing` | `core` | List Aliasing (Trap) | `instant` | None (Standard Heap Visualizer) |
| 6 | `funcCall` | `core` | Functions & Scope | `instant` | None (Standard Call Stack) |
| 7 | `recursion` | `core` | Recursion fact(4) | `instant` | None (Standard Call Stack Frame Depth) |
| 8 | `whileLoop` | `core` | While Countdown | `instant` | None (Standard Blackboard / Memory Boxes) |
| 9 | `linearSearch` | `algo` | Linear Search | `instant` | `renderStandardArrayVisualizer` (pointer scan) |
| 10 | `binarySearch` | `algo` | Binary Search | `instant` | `renderStandardArrayVisualizer` (low/mid/high divide & conquer) |
| 11 | `bubbleSort` | `algo` | Bubble Sort | `instant` | `renderBubbleSortVisualizer` (arena + matrix pass views) |
| 12 | `selectionSort` | `algo` | Selection Sort | `instant` | `renderSelectionSortVisualizer` (min_idx pointer + swap) |
| 13 | `insertionSort` | `algo` | Insertion Sort | `instant` | `renderInsertionSortVisualizer` (key card insertion) |
| 14 | `quickSort` | `algo` | Quick Sort | `instant` | `renderQuickSortVisualizer` (pivot partition & recursion) |
| 15 | `mergeSort` | `algo` | Merge Sort | `instant` | `renderMergeSortVisualizer` (left/right subarray merge) |
| 16 | `stackDS` | `ds` | Stack (LIFO) | `instant` | `renderStackDS` (vertical spring beaker + TOS pointer) |
| 17 | `nextGreater` | `ds` | Next Greater (Stack) | `instant` | `renderStackDS` / `renderArrayDS` (monotonic stack) |
| 18 | `queueDS` | `ds` | Queue (FIFO) | `instant` | `renderQueueDS` (horizontal FIFO pipe, Front/Rear) |
| 19 | `graphBFS` | `ds` | Graph BFS (List) | `instant` | `renderGraphDS` (8-node tree BFS queue traversal) |
| 20 | `graphDFS` | `ds` | Graph DFS (List) | `instant` | `renderGraphDS` (8-node tree DFS stack backtracking) |
| 21 | `graphBFSNodes` | `ds` | Graph BFS (Nodes) | `real` | `renderGraphDS` (6-node OOP Node BFS queue scan) |
| 22 | `graphDFSOOP` | `ds` | Graph DFS (OOP) | `real` | `renderGraphDS` (6-node OOP defaultdict DFS backtracking) |
| 23 | `ipBarChart` | `ip` | Comparative Bar Chart | `real` | Pyodide Matplotlib Canvas (`#plot-image-container`) |
| 24 | `ipLinePlot` | `ip` | Quarterly Line Plot | `real` | Pyodide Matplotlib Canvas (`#plot-image-container`) |
| 25 | `ipHistogram` | `ip` | Score Histogram | `real` | Pyodide Matplotlib Canvas (`#plot-image-container`) |
| 26 | `ipPandasPlot` | `ip` | Pandas DataFrame Plot | `real` | Pyodide Pandas + Matplotlib Canvas |

---

## 4. Current Animation Inventory & Visualizer Architecture

### 4.1 Dispatch & Lifecycle
Currently in `js/visualizer.js`:
- Stepping forward or backward triggers `renderTrace()` which calls `renderDataStructures(snap, activeLine)`.
- `renderDataStructures` inspects `snap.globals`, `snap.vars`, and `codeInput.value`:
  - If graph-related: invokes `renderGraphDS`.
  - If stack-related: invokes `renderStackDS`.
  - If queue-related: invokes `renderQueueDS`.
  - If array-related: invokes `renderArrayDS`, which heuristics-checks for sorting/search algorithm sub-types and branches:
    - `renderBubbleSortVisualizer` (lines 507–870)
    - `renderSelectionSortVisualizer` (lines 245–312)
    - `renderInsertionSortVisualizer` (lines 313–379)
    - `renderQuickSortVisualizer` (lines 380–450)
    - `renderMergeSortVisualizer` (lines 451–506)
    - `renderStandardArrayVisualizer` (lines 871–1010)

### 4.2 Architectural Shortcomings of Existing Dispatch
The existing dispatch relies heavily on inspecting local variable names (`vars.min_idx`, `vars.pivot`, `vars.key`, `vars.temp`) and regex scanning `codeInput.value`. This heuristic can produce false matches if a user defines similar variable names in custom programs.
**Target Improvement:** An explicit animation registry (`DevArenaAnimations[presetId]`) will allow direct, deterministic lookup for known presets while keeping the heuristic fallback intact for custom programs.

---

## 5. Runtime Compatibility & External Contract Analysis

The following external contracts **must** remain 100% backward compatible:
1. `window.PRESETS` and `global.PRESETS`: Must contain all 26 exact keys mapped to Python string values.
2. `js/tests.js`: 19 Golden Tests rely on `_PRESETS.baseTax`, `_PRESETS.ifElse`, `_PRESETS.recursion`, `_PRESETS.aliasing`, `_PRESETS.binarySearch`, `_PRESETS.stackDS`, `_PRESETS.bubbleSort`, `_PRESETS.graphBFS`, `_PRESETS.graphDFS`, `_PRESETS.selectionSort`, `_PRESETS.insertionSort`, `_PRESETS.quickSort`, `_PRESETS.mergeSort`.
3. `build.js`: Loops over `Object.keys(window.PRESETS)` and validates AST generation on all instant presets.
4. `js/ui.js`: `loadPreset(key)` references `PRESETS[key]`, checks `isIpPreset = key.startsWith('ip')`, and checks `isDsPreset = [...]`.
5. `index.html`: Chip buttons use `data-preset="<key>"` and `#preset-select` option values match `<key>`.

---

## 6. Build Pipeline & Standalone Distribution Analysis

In `build.js`:
- `JS_FILES` lists 16 JavaScript modules bundled into the distribution.
- When `compile_presets.js` is introduced:
  - It will generate `js/presets.js` and `js/animations.js`.
  - `build.js` should execute `compile_presets.js` at the very beginning of the build sequence, ensuring `js/presets.js` and `js/animations.js` are freshly synchronized from `presets/`.
  - `js/animations.js` must be added to `JS_FILES` in `build.js` and included as `<script src="js/animations.js?v=2.3"></script>` in `index.html`.
  - Both `devarena-dryrun.bundle.html` and `dist/index.html` will embed the generated code directly with zero runtime network fetching, maintaining 100% offline functionality.

---

## 7. Identified Risks & Mitigation Strategies

| Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| **Drift between `code.py` and runtime `PRESETS`** | Inconsistency between developer edits in Python and what runs in browser. | Automated `scripts/compile_presets.js` hooked directly into `node build.js`. Any missing file or duplicate ID immediately aborts build with exit code 1. |
| **Broken Variable Heuristics for Custom Code** | Custom programs in editor fail to visualize if visualizer relies strictly on preset ID. | Hybrid dispatch: First check deterministic plugin by `activePresetId`. If not found or if custom code is running, fall back cleanly to existing heuristic variable inspection. |
| **Python Syntax Errors in `code.py`** | Presets fail to execute or pass golden tests. | Compiler script compiles every `code.py` with Node `pyodide` or Python AST check (`python3 -m py_compile`) during build. |
| **Bundle Size Bloat** | Standalone HTML files become unnecessarily large. | Keep `meta.json` lightweight, avoid redundant boilerplate, and maintain deterministic concatenation. |
| **Unapproved Git Operations** | Accidental pushes or branch disruption. | Strict policy: NEVER run `git push`. All operations remain local and verified. |

---

## 8. Specification Inconsistencies & Resolutions

1. **Missing Files:** The specification refers to `scripts/compile_presets.js`, `js/animations.js`, and `presets/`. These do not yet exist in the repository. We will create them in Phase 2 through Phase 4.
2. **Preset Count:** Initial prompt mentioned 19 to 26 presets. Audit confirms exactly **26 presets**: 8 Core, 7 Algorithms, 7 Data Structures, and 4 CBSE IP / Matplotlib. All 26 must be systematically migrated.
3. **Animation Granularity:** Not all 26 presets need custom `animation.js` modules. Core presets (e.g. `baseTax`, `ifElse`) will only have `code.py` and `meta.json`. Only presets with custom visualizers will have `animation.js`.

---

## 9. Recommended Incremental Migration Sequence

```text
Phase 0: Baseline Audit (Completed)
   ↓
Phase 1: Architecture & Dispatch Contract (Wire js/animations.js hook into visualizer.js)
   ↓
Phase 2: Core Presets Migration (8 presets: code.py + meta.json)
   ↓
Phase 3: Algorithms Presets Migration (7 presets: code.py + meta.json + animation.js)
   ↓
Phase 4: Data Structures Presets Migration (7 presets: code.py + meta.json + animation.js)
   ↓
Phase 5: IP / Matplotlib Presets Migration (4 presets: code.py + meta.json)
   ↓
Phase 6: Presets Compiler Implementation (scripts/compile_presets.js)
   ↓
Phase 7: Build Integration (build.js & index.html updates)
   ↓
Phase 8: Comprehensive Verification (Golden Tests, Python compile, CDP Browser Tests)
```
