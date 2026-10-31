# Specification: Modular Presets & Dedicated Animation Architecture

**Document:** `docs/specs/SPEC-modular-presets.md`  
**Status:** In Review (Gated Phase 1)  
**Author:** Antigravity  

---

## Assumptions I'm Making:
1. **Existing Runtime Compatibility:** `window.PRESETS` (and `global.PRESETS`) remains the canonical dictionary exposed to the browser runtime and test suites so existing UI buttons, dropdowns, and test runners require zero breaking changes.
2. **Standard Python `.py` Execution:** Every `code.py` file is a valid, standalone Python script that can be executed directly from terminal via `python3 path/to/code.py` without syntax errors.
3. **Automated Build Assembly:** An automated compiler script (integrated into `node build.js`) reads all preset folders on build, verifies their contents, and generates the consolidated runtime bundle so single-file distribution (`dist/index.html` and `devarena-dryrun.bundle.html`) remains 100% self-contained.
4. **Gradual Animation Extraction:** Core simple presets (e.g. `baseTax`, `ifElse`, `whileLoop`) only require `code.py` and `meta.json`. Complex presets with dedicated canvases (Sorting, Binary Search, Stacks, Queues, Graphs) have dedicated `animation.js` modules that hook cleanly into the visualizer pipeline.
5. **No Network Latency:** We compile/bundle the presets at build time rather than fetching dozens of individual files over asynchronous HTTP fetch calls in the browser, ensuring instantaneous loading and offline standalone operation.

---

## 1. Objective
Transform the monolithic preset management and visualizer implementation in DevArena Studio into a modular, maintainable architecture. Maintainers can open a dedicated folder for any algorithm, write native Python code in `code.py`, write its custom canvas/SVG animations in `animation.js`, and have `build.js` assemble and verify the distribution automatically.

### User Stories & Acceptance Criteria
- **US1 (Python Maintainer):** As a developer editing an algorithm (e.g., Graph BFS), I can open `presets/data_structures/graph_bfs_nodes/code.py`, edit it with full Python syntax highlighting, formatting, and linting, and test it directly with `python3 code.py`.
- **US2 (Frontend / Animation Maintainer):** As an animation engineer, I can open `animation.js` within the same algorithm directory to tweak the canvas visualizer without wading through the 3,000 lines of `js/visualizer.js`.
- **US3 (DevArena User):** When running DevArena Studio in the browser, all 26 presets, dropdowns, chip selectors, trace scrubbing, and custom animations work identically with zero performance degradation or broken links.
- **US4 (Build System):** Running `node build.js` automatically compiles the preset directory into the protected bundles, runs all 19 Golden Tests, and verifies integrity.

---

## 2. Tech Stack & Commands

### Tech Stack
- **Languages:** JavaScript (ES6+ modular, Node.js), Python 3.10+
- **Runtimes:** Browser (Chromium / Firefox / Safari), Node.js v18+, WebAssembly (Pyodide CPython 3.14)
- **Tooling:** Headless Chromium CDP harness for visual verification

### Executable Commands
```bash
# 1. Build and verify all bundles and run 19 golden trace tests
node build.js

# 2. Compile/sync presets directory into runtime registry
node scripts/compile_presets.js

# 3. Run dry-run and preset visual regression test suite in headless browser
node --experimental-websocket scripts/test_dry_run_interview_button.js

# 4. Start local development server
python3 serve.py
```

---

## 3. Project Structure

```text
presets/
├── core/
│   ├── base_tax/
│   │   ├── code.py
│   │   └── meta.json
│   ├── star_pattern/
│   │   ├── code.py
│   │   └── meta.json
│   ├── nested_loops/
│   │   ├── code.py
│   │   └── meta.json
│   ├── if_else/
│   │   ├── code.py
│   │   └── meta.json
│   ├── aliasing/
│   │   ├── code.py
│   │   └── meta.json
│   ├── func_call/
│   │   ├── code.py
│   │   └── meta.json
│   ├── recursion/
│   │   ├── code.py
│   │   └── meta.json
│   └── while_loop/
│       ├── code.py
│       └── meta.json
├── algorithms/
│   ├── linear_search/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   ├── binary_search/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   ├── bubble_sort/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   ├── selection_sort/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   ├── insertion_sort/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   ├── quick_sort/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   └── merge_sort/
│       ├── code.py
│       ├── animation.js
│       └── meta.json
├── data_structures/
│   ├── stack_ds/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   ├── queue_ds/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   ├── next_greater/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   ├── graph_bfs/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   ├── graph_dfs/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   ├── graph_bfs_nodes/
│   │   ├── code.py
│   │   ├── animation.js
│   │   └── meta.json
│   └── graph_dfs_oop/
│       ├── code.py
│       ├── animation.js
│       └── meta.json
└── ip/
    ├── comparative_bar_chart/
    │   ├── code.py
    │   └── meta.json
    ├── multi_line_trend/
    │   ├── code.py
    │   └── meta.json
    ├── score_histogram/
    │   ├── code.py
    │   └── meta.json
    └── pandas_dataframe/
        ├── code.py
        └── meta.json

scripts/
└── compile_presets.js      → Reads presets/ and emits js/presets.js and js/animations.js
```

---

## 4. Code Style & Contracts

### A. Preset Metadata Contract (`meta.json`)
```json
{
  "id": "graphBFSNodes",
  "folder": "graph_bfs_nodes",
  "title": "Graph BFS (Nodes)",
  "category": "Data Structures",
  "engine": "real",
  "viewMode": "live",
  "badge": "O(V + E)",
  "description": "OOP Breadth-First Search traversal with vertex Node objects and FIFO queue"
}
```

### B. Python Preset Contract (`code.py`)
```python
"""
CBSE Class 12 CS / Interview Prep: Graph BFS using OOP Node representation.
"""
from collections import deque

class Node:
    def __init__(self, name):
        self.name = name
        self.neighbors = []

    def add_neighbor(self, neighbor_node):
        if neighbor_node not in self.neighbors:
            self.neighbors.append(neighbor_node)

# ... clean, standard Python runnable directly via python3 code.py ...
```

### C. Animation Contract (`animation.js`)
```javascript
/**
 * Animation & visualization plugin for Graph BFS Nodes
 */
(function(root) {
  const plugin = {
    id: 'graphBFSNodes',
    
    /**
     * Determines whether this animation plugin handles the current snapshot
     */
    supports(snap, vars) {
      return Boolean(vars && (vars.g || vars.graph) && vars.queue);
    },

    /**
     * Renders the custom visualizer canvas/DOM
     */
    render(container, snap, vars, options) {
      // Custom SVG / Canvas / Node drawing logic
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = plugin;
  } else {
    root.DevArenaAnimations = root.DevArenaAnimations || {};
    root.DevArenaAnimations['graphBFSNodes'] = plugin;
  }
})(typeof window !== 'undefined' ? window : global);
```

---

## 5. Testing Strategy
1. **Automated Unit & Golden Trace Tests (`node build.js`)**:
   - Compiles preset directory and ensures 19/19 Golden Trace Tests continue to pass with 100% fidelity on both raw and obfuscated payloads.
2. **Code Syntax Verification**:
   - Python syntax test: Every single `code.py` is parsed or executed via Python compiler to ensure zero syntax or indentation errors.
3. **Automated Visual Verification via Headless Chromium CDP**:
   - An automated script loads presets across categories (Core, Sorting, Graphs, IP Pandas) and asserts:
     - Code is accurately populated into `#code-input`.
     - Animation canvas renders with correct nodes and steps.
     - Scrubber steps forward and backward with zero console errors.

---

## 6. Boundaries

- **ALWAYS:**
  - Keep `code.py` standard Python compatible with Python 3.10+.
  - Run `node build.js` to regenerate bundles after making changes.
  - Maintain the exact keys in `PRESETS` so existing UI buttons, dropdowns, and external scripts continue working seamlessly.
  - Keep single-file standalone distribution (`dist/index.html` and `devarena-dryrun.bundle.html`) completely self-contained.

- **ASK FIRST:**
  - Renaming preset IDs or modifying preset menu grouping in the HTML.
  - Changing the visual design or colors of the animation canvases.

- **NEVER:**
  - Run `git push` without user instruction.
  - Break offline support by introducing dynamic runtime `fetch()` calls that fail in file:// protocol.
  - Silence or remove failing tests in `js/tests.js`.

---

## 7. Success Criteria
1. **File Separation:** All 26 presets have their own dedicated folder with native `code.py`.
2. **Animation Modularization:** Dedicated animations (Sorting, Search, Stacks, Queues, Graphs) are separated from `visualizer.js` into clean `animation.js` modules.
3. **Automated Compilation:** `node scripts/compile_presets.js` (and `node build.js`) compiles everything into `js/presets.js` and distribution bundles in under 2 seconds.
4. **Zero Regressions:** 19/19 Golden Tests pass; browser UI and visualizers behave identically.
5. **Standalone Execution:** Running `python3 presets/data_structures/graph_bfs_nodes/code.py` executes successfully in terminal.

---

## 8. Open Questions
*(None at this stage; requirements and directory structure were refined and confirmed during interview-me).*
