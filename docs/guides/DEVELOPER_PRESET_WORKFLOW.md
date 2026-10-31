# Developer Preset & Animation Workflow Guide

**Project:** DevArena Studio  
**Target Audience:** Algorithmic Engineers, Python Curriculum Authors, and Frontend Animation Developers  
**Architecture:** Modular Presets & Dedicated Animation Architecture  

---

## 1. Overview & Architecture

DevArena Studio organizes presets and algorithmic visualizations into self-contained, modular directories under `presets/<category>/<preset_slug>/`. 

Each algorithm is isolated into its own folder containing:
1. Native Python source code (`code.py`).
2. Declarative metadata (`meta.json`).
3. Dedicated canvas/DOM animation plugin (`animation.js`) *(optional, only for custom canvas/SVG animations)*.

At build time, the compilation script (`scripts/compile_presets.js`) scans `presets/`, validates folder naming, metadata schema, and Python availability, and compiles the modular files into two runtime registries:
- `js/presets.js`: Exposes `window.PRESETS` (and `PRESET_METADATA`) for UI dropdowns, buttons, and interpreter execution.
- `js/animations.js`: Exposes `window.DevArenaAnimations` registering dedicated visualization plugins.

The production build pipeline (`node build.js`) automatically executes the preset compiler, tests the Golden Trace suite, and bundles all modular assets into self-contained offline standalone distributions (`dist/index.html` and `devarena-dryrun.bundle.html`).

```text
presets/
├── core/                   # Fundamentals (generic AST trace & memory boxes)
│   └── <preset_slug>/
│       ├── code.py         # Native standalone Python script
│       └── meta.json       # Preset ID, title, category, engine
├── algorithms/             # Search, sort, recursion (custom animations)
│   └── <preset_slug>/
│       ├── code.py
│       ├── meta.json
│       └── animation.js    # Dedicated card/matrix rendering plugin
├── data_structures/        # Stacks, queues, trees, graphs
│   └── <preset_slug>/
│       ├── code.py
│       ├── meta.json
│       └── animation.js    # Dedicated SVG/DOM visualizer plugin
└── ip/                     # CBSE Informatics Practices (Matplotlib & Pandas)
    └── <preset_slug>/
        ├── code.py
        └── meta.json
```

---

## 2. Step-by-Step: Adding or Modifying a Preset

### Step 1: Create the Preset Folder

Choose the appropriate category:
- `core`: Basic control flow, loops, functions, scoping, aliasing.
- `algorithms`: Searching, sorting, divide-and-conquer algorithms.
- `data_structures`: Linear & non-linear structures (stacks, queues, trees, graphs).
- `ip`: Informatics Practices plotting (Matplotlib, Pandas, Seaborn).

Create a snake_case directory under `presets/<category>/`:
```bash
mkdir -p presets/algorithms/ternary_search
```

### Step 2: Write Native Python Source (`code.py`)

Place the algorithm code into `presets/<category>/<preset_slug>/code.py`.
- Ensure it is **valid Python 3**.
- Keep standard inputs self-contained (avoid interactive `input()` unless accompanied by dry-run values).
- If creating visual arrays or structures, use standard variables (e.g., `arr = [...]`, `target = ...`).

Example `presets/algorithms/ternary_search/code.py`:
```python
def ternary_search(arr, target):
    left = 0
    right = len(arr) - 1
    
    while left <= right:
        mid1 = left + (right - left) // 3
        mid2 = right - (right - left) // 3
        
        if arr[mid1] == target:
            return mid1
        if arr[mid2] == target:
            return mid2
            
        if target < arr[mid1]:
            right = mid1 - 1
        elif target > arr[mid2]:
            left = mid2 + 1
        else:
            left = mid1 + 1
            right = mid2 - 1
            
    return -1

numbers = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
found_idx = ternary_search(numbers, 23)
print(f"Index: {found_idx}")
```

### Step 3: Author Metadata (`meta.json`)

Create `presets/<category>/<preset_slug>/meta.json`:
- `id`: CamelCase identifier matching the internal key (e.g., `ternarySearch`).
- `folder`: Must match the directory basename exactly (e.g., `ternary_search`).
- `title`: Display name for dropdowns and chip selectors (e.g., `Ternary Search`).
- `category`: Matches parent folder (`core`, `algorithms`, `data_structures`, or `ip`).
- `engine`: Execution engine: `'ast'` (in-browser AST interpreter) or `'cpython'` (Pyodide WebAssembly engine).
- `hasCustomAnimation`: Boolean flag indicating whether `animation.js` is included.

Example `meta.json`:
```json
{
  "id": "ternarySearch",
  "folder": "ternary_search",
  "title": "Ternary Search",
  "category": "algorithms",
  "engine": "ast",
  "hasCustomAnimation": true
}
```

### Step 4: Author Custom Animation (`animation.js`) — When Required

#### When is a custom animation needed?
- **Not Needed (Generic Presets)**: If your algorithm only requires standard variable tracking, blackboard state, scope inspection, and execution call stacks (e.g., math problems, nested loops, basic recursion), **omit `animation.js`**. The visualizer automatically renders generic AST execution traces and memory boxes.
- **Needed (Interactive Canvas / DS Presets)**: If your algorithm has dedicated arrays, pointers, graph diagrams, beakers, or custom cards (e.g., binary search windows, sorting swap bars, stack push/pop stages, graph node trees), create `animation.js`.

#### Plugin Structure
Plugins register into `DevArenaAnimations[presetId]`. The plugin receives `(container, snap, vars, helpers)`.

Example `animation.js`:
```javascript
/**
 * Animation plugin for Ternary Search
 */
(function(root) {
  const plugin = {
    id: 'ternarySearch',
    render(container, snap, vars, helpers) {
      if (helpers && helpers.badge) helpers.badge.textContent = '⚡ Ternary Search';

      // Extract state variables from interpreter snapshot
      const items = (vars.arr && vars.arr.value) ? vars.arr.value : (vars.numbers && vars.numbers.value ? vars.numbers.value : []);
      const left = vars.left !== undefined ? Number(vars.left.value) : null;
      const mid1 = vars.mid1 !== undefined ? Number(vars.mid1.value) : null;
      const mid2 = vars.mid2 !== undefined ? Number(vars.mid2.value) : null;
      const right = vars.right !== undefined ? Number(vars.right.value) : null;
      const target = vars.target !== undefined ? vars.target.value : null;

      if (helpers && helpers.statusSummary) {
        helpers.statusSummary.innerHTML = `Pointers: left=${left} | mid1=${mid1} | mid2=${mid2} | right=${right} | Target: <strong>${target}</strong>`;
      }
      if (helpers && helpers.complexity) {
        helpers.complexity.innerHTML = `💡 <strong>Divide &amp; Conquer:</strong> Splits search space into 3 parts each step. Time Complexity: <strong>O(log₃ n)</strong>. Space: <strong>O(1)</strong>.`;
      }

      // Render custom DOM nodes inside container
      container.innerHTML = `<div class="ds-array-stage">...</div>`;
      return true; // Return true to indicate custom rendering handled
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['ternarySearch'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
```

#### Helpers Passed to `render()`:
- `helpers.statusSummary`: HTML element for execution status text above the canvas.
- `helpers.badge`: Badge element displaying active visualizer mode.
- `helpers.complexity`: Callout banner element for CBSE complexity and notes.
- `helpers.snapshots`: Full array of execution snapshots for scrubbing.
- `helpers.currentIndex`: Current step index being rendered.
- `helpers.escapeHtml`: Sanitization utility for safe HTML interpolation.

---

## 3. How Animation Dispatch Operates

The runtime visualizer (`js/visualizer.js`) routes rendering in `renderVisualization()` via deterministic preset dispatch:

```javascript
// Deterministic animation dispatch for modular presets
const presetSelect = document.getElementById('preset-select');
const currentKey = (typeof window !== 'undefined' && window.activePresetId) || (presetSelect ? presetSelect.value : null);
const animRegistry = (typeof window !== 'undefined' && window.DevArenaAnimations) || (typeof DevArenaAnimations !== 'undefined' ? DevArenaAnimations : null);

if (currentKey && currentKey !== 'custom' && animRegistry && animRegistry[currentKey] && typeof animRegistry[currentKey].render === 'function') {
  const handled = animRegistry[currentKey].render(dsContainer, snap, vars, helpers);
  if (handled !== false) return; // Custom animation completed
}

// Fallback: Generic AST visualizer & blackboard execution
renderGenericMemoryStage(snap, vars);
```

1. If the user loads a preset with an active animation plugin, `animRegistry[currentKey].render(...)` is invoked.
2. If `render(...)` returns `true`, rendering stops (custom visuals handled).
3. If no plugin is registered, or `render()` returns `false`, execution automatically falls back to the generic visualizer pipeline (AST trace, scope inspector, heap memory tables, and blackboard).
4. When switching to custom code input (`currentKey === 'custom'`), custom animations are bypassed and the generic engine takes over.

---

## 4. Verification & Testing

### 1. Test Python Source Independently

Verify individual Python presets:
```bash
# Run single preset directly with Python 3
python3 presets/algorithms/binary_search/code.py

# Verify syntax and non-blocking execution across all 26 presets
python3 scripts/verify_all_python_presets.py
```

### 2. Compile Presets & Animations

Run the preset compiler:
```bash
node scripts/compile_presets.js
```
The compiler verifies:
- All folders contain `code.py` and `meta.json`.
- `meta.json` schema contains required keys (`id`, `folder`, `title`, `category`, `engine`).
- Folder names match `meta.folder`.
- Preset IDs are unique (no duplicates).
- `code.py` is non-empty.
- Emits consolidated `js/presets.js` and `js/animations.js`.

### 3. Build & Run Golden Trace Suite

Run the production build:
```bash
node build.js
```
The build pipeline automatically:
1. Re-compiles presets and animations.
2. Verifies CSS brace balance across all modular stylesheets.
3. Inlines stylesheets and protected scripts into single-file bundles:
   - `dist/index.html` (Standalone production distribution)
   - `devarena-dryrun.bundle.html` (Protected test bundle)
4. Runs all 19 Golden Trace Tests across both developer source and obfuscated payloads.

### 4. Run End-to-End Standalone Browser Suite

Verify the generated distribution inside headless Chromium directly over `file://`:
```bash
node scripts/test_all_26_presets_standalone.js
```
This test exercises all 26 presets (8 Core, 7 Algorithms, 7 Data Structures, 4 IP), verifies trace scrubbing forward and backward, checks visualizer DOM nodes, and tests Plot tab activation.

---

## 5. Troubleshooting Compiler & Build Errors

### Error: `Folder name mismatch in presets/.../meta.json`
- **Cause**: The `"folder"` attribute in `meta.json` does not match the actual parent directory name.
- **Fix**: Update `"folder": "<actual_folder_name>"` in `meta.json`.

### Error: `Duplicate preset id 'xyz' found in ...`
- **Cause**: Two presets share the same `"id"` string in `meta.json`.
- **Fix**: Ensure every preset has a globally unique camelCase ID.

### Error: `Missing code.py in presets/...`
- **Cause**: Directory was created without a Python source file.
- **Fix**: Create `code.py` with standalone, executable Python code.

### Error: `Invalid JSON in presets/.../meta.json`
- **Cause**: Trailing commas or syntax errors in JSON.
- **Fix**: Format `meta.json` with valid JSON.

### Error: Standalone Distribution Missing Styles
- **Cause**: Stylesheet `<link>` tags in `index.html` modified without updating `cssLinksRegex` in `build.js`.
- **Fix**: `build.js` matches `href="css/modals.css(?:\?[^"]*)?"`. Ensure any added stylesheets are registered in `CSS_FILES` within `build.js`.
