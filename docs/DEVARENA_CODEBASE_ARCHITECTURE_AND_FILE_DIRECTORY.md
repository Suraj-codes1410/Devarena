# DevArena Studio: Codebase Architecture & Complete File Directory

> **Comprehensive Technical Reference Manual**: Detailing the structural role, internal mechanisms, and interactions of every file across the DevArena Studio codebase.

---

## 1. System Architecture Overview & Data Flow

DevArena Studio is organized as a decoupled, multi-tier visual execution platform. The system operates on a **Single-Source Normalized Snapshot Protocol**, ensuring the UI visualizers never care which engine executed the student's Python code.

```mermaid
flowchart TD
    StudentCode["Student Python Code (main.py)"] --> UI["UI Controller (js/ui.js)"]
    UI --> Router{"Import Inspection: pandas / matplotlib / datetime?"}

    subgraph Tier1 ["Tier 1: Instant Engine (< 2 ms)"]
        Lexer["js/lexer.js (Tokenization)"]
        Parser["js/parser.js (AST Construction)"]
        Interpreter["js/interpreter.js (AST Walker & Snapshots)"]
        Lexer --> Parser --> Interpreter
    end

    subgraph Tier2 ["Tier 2: Real Python CPython 3.14 (WASM Worker)"]
        EngineReal["js/engine-real-python.js (Worker Bridge)"]
        Worker["js/pyodide-worker.js (Isolated Thread)"]
        Tracer["tracer.py (sys.settrace & AST Synthesis)"]
        Agg["Matplotlib Virtual Agg Canvas"]
        EngineReal --> Worker --> Tracer --> Agg
    end

    Router -->|"Standard CBSE CS (083)"| Tier1
    Router -->|"Data Science / IP (065)"| Tier2

    Tier1 -->|"Unified Snapshot Protocol"| VisualCore["Visualizer Engine (js/visualizer.js)"]
    Tier2 -->|"Unified Snapshot Protocol"| VisualCore

    subgraph Visualizers ["Visualizer & Presentation Surface (60 FPS)"]
        Plugins["14 Animation Plugins (js/animations.js)"]
        Flowchart["Live SVG Flowchart (js/flowchart.js)"]
        Memory["Memory Boxes & List Aliasing"]
        TraceTable["CBSE Blackboard Trace Table"]
        Console["Monospace Terminal Output"]
    end

    VisualCore --> Plugins
    VisualCore --> Flowchart
    VisualCore --> Memory
    VisualCore --> TraceTable
    VisualCore --> Console
```

---

## 2. Core Execution Engines & Parsers (`js/`)

These modules constitute the runtime foundation responsible for compiling and executing student code:

| File Name | Functional Scope & Architectural Role |
| :--- | :--- |
| **`js/lexer.js`** | **Tokenizer / Lexical Analyzer**: Scans raw Python code string into discrete tokens (keywords `for`, `while`, `if`, `try`, `except`, identifiers, operators, numerical literals, string literals, and indentation markers). Enforces Python-style indentation tracking with explicit `INDENT` and `DEDENT` tokens. |
| **`js/parser.js`** | **Recursive-Descent Parser**: Consumes tokens emitted by `lexer.js` and constructs a structured Python **Abstract Syntax Tree (AST)**. Implements grammar nodes for `AssignStmt`, `AugAssignStmt`, `ForStmt`, `WhileStmt`, `IfStmt`, `TryStmt`, and `FunctionDef`. Handles operator precedence and expression parsing. |
| **`js/interpreter.js`** | **Tier 1: Instant Engine**: Traverses the AST in pure JavaScript. Runs in **< 2 milliseconds**, maintains the virtual symbol table, tracks variable mutations, executes loop iterations, handles function frames, and records step-by-step **Snapshot** objects for time-travel timeline scrubbing. Implements infinite-loop threshold safety caps (2,000 steps). |
| **`js/engine-real-python.js`** | **Real Python Engine Coordinator**: Main-thread JavaScript controller that communicates with the Pyodide Web Worker. Manages worker spawning, message streaming, loading progress tracking, stdin queue pre-collection, and the **hard 3.0-second watchdog timer** that kills runaway threads. |
| **`js/pyodide-worker.js`** | **Tier 2: Background Web Worker**: Runs Pyodide (WASM CPython 3.14) in an isolated background thread. Auto-loads scientific packages (`pandas`, `matplotlib`, `numpy`) and executes the `tracer.py` harness. |

---

## 3. CPython 3.14 Backend & Tracing (`tracer.py`, Root Files)

These files execute inside the WebAssembly runtime to capture real CPython internal states:

| File Name | Functional Scope & Architectural Role |
| :--- | :--- |
| **`tracer.py`** | **The Core Introspection Engine**: Hooks directly into CPython's execution engine via `sys.settrace` to record line-by-line executions, local symbol tables (`frame.f_locals`), and call stack frames without altering user code. Configures Matplotlib's headless `FigureCanvasAgg` backend to capture charts into Base64 PNG URLs, detects Pandas `DataFrame` objects to extract `shape` and `columns`, and synthesizes CBSE exam step explanations. |
| **`test_tracer.py`** | **Python Unit Tests**: Standalone test suite verifying that `tracer.py` accurately traces assignments, loops, function returns, exceptions, list aliasing, and Pandas data structures. |
| **`test_worker_lifecycle.js`** | **Worker Stress Tests**: Tests Web Worker initialization, message passing, watchdog timeouts, and graceful recovery from infinite loops. |
| **`serve.py`** | **Zero-Dependency Local HTTP Server**: Lightweight Python development server configured with `Cross-Origin-Opener-Policy: same-origin` (COOP) and `Cross-Origin-Embedder-Policy: require-corp` (COEP) headers required by WebAssembly. |

---

## 4. Visualizers, Flowcharts & UI Coordination (`js/`, `css/`)

These files manage user interaction, layout responsiveness, and 60 FPS animations:

| File Name | Functional Scope & Architectural Role |
| :--- | :--- |
| **`js/ui.js`** | **Master UI Controller**: Coordinates the code editor, time-travel player controls, scrubber slider, speed dropdown, Memory Boxes rendering, STDOUT terminal rendering, CBSE Blackboard Trace Table, and fullscreen `Present` mode. |
| **`js/visualizer.js`** | **Visualizer Core & Plugin Host**: Manages algorithm visualizer panels, canvas coordinate systems, and generic memory/trace renderers. Dispatches execution to active animation plugins. |
| **`js/animations.js`** | **14 Custom Animation Plugins**: Auto-compiled registry of dedicated algorithm visualizers (Binary Search pointer tracking, Bubble/Selection/Quick/Merge Sort array bars, Graph BFS/DFS node networks). |
| **`js/flowchart.js`** | **Live SVG Flowchart Engine**: Converts the AST into an interactive vector graphic diagram. Dynamically animates the `.active-flow-node` glow on the executing statement as the scrubber advances. |
| **`js/app.js`** | **Application Entrypoint**: Boots up the application on `DOMContentLoaded`, binds keyboard shortcuts (`Ctrl+Enter`, `Space`, `←`, `→`), connects buttons, and checks URL parameters (e.g. `?test=1`). |
| **`js/utils.js`** | **Helper Utilities**: Common sanitization functions (`escapeHtml`), number formatters, and DOM query helpers. |

### Stylesheet Architecture (`css/`)
- **`css/main.css`**: Global layout, editor gutters, dark/light themes, memory boxes, monospace `#console-output`, and story cards.
- **`css/visualizer.css`**: Styles for sorting array bars, graph nodes, binary search pointer badges, and animations.
- **`css/flowchart.css`**: SVG node layouts, connector arrows, decision diamonds, and cyan active glow pulses.
- **`css/pvm.css`**: Virtual Machine bytecode list, opcode pills, and operand tray stack.
- **`css/modals.css`**: Dialog styling for Lab Record, Concept Bridge, Predictor Quiz, and Help guides.

---

## 5. Curriculum Content, Presets & Pedagogy (`js/`, `presets/`, `pyqs/`)

These files contain educational content and board-exam specific tools:

| File Name | Functional Scope & Architectural Role |
| :--- | :--- |
| **`js/presets.js`** | **Compiled Presets Registry**: Auto-compiled bundle of all **26 syllabus presets** (Core, Algorithms, Data Structures, IP) with their source code and metadata. |
| **`presets/`** | **Modular Preset Directories**: Contains 26 standalone folders (`code.py`, `meta.json`, `animation.js`) organized under `core/`, `algorithms/`, `data_structures/`, and `ip/`. |
| **`js/terminology.js`** | **Dual-Vocabulary Dictionary**: Maps everyday friendly analogies (e.g., *labeled sticky notes on storage boxes*) to official CBSE Board Exam technical phrasing (*bound identifier to symbol table*). |
| **`js/challenge.js`** | **🎯 Exam Predictor Engine**: Powers the output prediction quiz modal, testing students on *"What will this code print?"* with immediate evaluation. |
| **`js/lab-record.js`** | **📋 CBSE Lab Record Generator**: Formats and exports practical lab sheets with Aim, Algorithm, Code, and Verified Output ready for printing. |
| **`js/pyq-data.js`** | **📝 CBSE PYQs Dataset**: Archive of authentic previous year board exam dry-run questions. |
| **`js/interview-data.js`** | **💼 Interview Questions Hub**: Curated coding interview patterns (Two Pointers, Sliding Window, Monotonic Stack, Graphs) with progressive hints and optimal solutions. |
| **`js/case-data.js`** | **🧩 Case-Based Scenarios**: Real-world curriculum case studies and practical application exercises. |
| **`js/tests.js`** | **19 Golden Trace Tests**: Automated regression test suite verifying algorithms (Bubble/Quick/Merge Sort, BFS/DFS, recursion, aliasing, math fidelity). |

---

## 6. Build, Bundling & Distribution Files (`build.js`, `dist/`, Root HTML)

These files package DevArena Studio into a self-contained offline application:

| File / Directory | Functional Scope & Architectural Role |
| :--- | :--- |
| **`build.js`** | **The Master Bundler Pipeline**: Compiles presets, verifies CSS brace balance, executes all 19 Golden Tests on developer source and obfuscated code, and inlines all assets into standalone bundles. |
| **`dist/index.html`** | **Production Distribution Bundle**: Fully self-contained, single-file HTML version containing inlined CSS, obfuscated JS, and all 26 presets. Works offline via `file://`. |
| **`dist/devarena.bundle.protected.js`** | **Obfuscated Core Payload**: Scrambled, tamper-resistant bundle of the proprietary AST interpreter and visualizer logic. |
| **`index.html`** | **Developer Entrypoint**: Main modular HTML file loading individual stylesheets and scripts for local editing and debugging. |
| **`devarena-dryrun.bundle.html`** | **Self-Contained Dry-Run Bundle**: Standalone single-file bundle packaged specifically for dry-run visualization. |
| **`scripts/`** | **Automation & Test Tooling**: Build-time scripts including `compile_presets.js`, headless CDP browser tests, and PDF generators. |
| **`vendor/`** | **Offline WASM Dependencies**: Pre-cached Pyodide runtime wheels and WebAssembly binaries. |
| **`docs/`** | **Documentation & Whitepapers**: Architectural specifications, developer preset workflows, and generated PDF handbooks. |

---

## 7. Architectural Guarantees & Verification Summary

Every code modification to the file tree is validated through three strict continuous verification gates:

1. **Syntax & CSS Brace Balancing**: `build.js` verifies that all 5 stylesheets maintain identical open and closing curly braces (`diff = 0`).
2. **19 Golden Trace Tests**: Tests algorithm execution against deterministic trace expectations in pure Node.js before emitting distribution bundles.
3. **26 Standalone Preset Verification**: Headless Chromium verifies that all 26 curriculum presets load and run flawlessly in `dist/index.html` under the offline `file://` protocol with zero console exceptions.
