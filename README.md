# DevArena Python Dry-Run Studio ⚡

> **Interactive Execution Visualizer & CBSE Class 11 & 12 Computer Science (083) / Informatics Practices (065) Pedagogical Platform**

[![CBSE Golden Trace Tests](https://img.shields.io/badge/CBSE%20Golden%20Tests-13%2F13%20Passing-success)](https://github.com/Suraj-codes1410/Devarena)
[![Zero-Dependency](https://img.shields.io/badge/Dependencies-Zero%20(Pure%20Vanilla%20JS%2FCSS)-blue)](https://github.com/Suraj-codes1410/Devarena)
[![Offline Compatible](https://img.shields.io/badge/Offline-100%25%20CORS--Free-brightgreen)](https://github.com/Suraj-codes1410/Devarena)

DevArena is an interactive, browser-based dry-run visualization studio designed specifically for the CBSE Class 11 & 12 Computer Science (083) curriculum. It provides an intuitive bridge between beginner mental models and strict board exam technical standards.

---

## 🌟 Key Highlights & Features

1. **Step-by-Step Python Interpreter**:
   - Pure JavaScript tree-walking interpreter supporting variable assignments, arithmetic, logic, conditional branching (`if/elif/else`), nested loops (`for in range`, `while`), and function recursion.
   - Immutable snapshot generation recording memory heap, local/global variables, call stack frames, and console stdout at each line of code.

2. **Live ISO 5807 Vector SVG Flowchart Engine**:
   - Generates standard vector SVG flowchart diagrams adhering to CBSE industry flowchart conventions (Oval terminators, Diamond decision blocks, Rectangle processes).
   - Manhattan orthogonal connector routing connecting loop iterations, condition bypasses, and branch convergence.
   - Interactive SVG pan/zoom toolbar and active execution node auto-centering.

3. **Data Structures & Algorithms Visualizer**:
   - **Bubble Sort Full Matrix Pass**: Full iteration pass table, left/right card swap animations, and sorted status indicators.
   - **Stack (LIFO) & Queue (FIFO)**: Dynamic beaker push/pop mechanics and conveyor queue animations.
   - **Graph BFS (Breadth-First Search)**: Level-order discovery tree, active exploration queue, and animated radar ripple waves.
   - **Graph DFS (Depth-First Search)**: Call stack visualization with animated dashed backtracking return edges.

4. **Python Virtual Machine (PVM) Conveyor**:
   - Simulates compilation of AST into Python bytecode instructions.
   - Live conveyor belt feeding bytecode instructions into the simulated CPU with register dials and evaluation stack.

5. **CBSE Pedagogical Tools**:
   - **Dual-Mode Concept Master**: Toggle instantly between 🌱 *Friendly Intuition* (beginner analogies) and 🎓 *Board Exam Standard* terminology.
   - **Predictor Challenge**: Interactive quiz modal testing student foresight before executing the next instruction.
   - **CBSE Lab Practical Journal Exporter**: Generates print-ready lab journal sheets with program code, execution dry-run trace table, and final output.
   - **Automated Golden Trace Suite (`?test=1`)**: 13 automated unit tests verifying core language semantics.

---

## 📁 Modular Directory Architecture

DevArena is structured into clean, decoupled layers following the Single Responsibility Principle:

```
Devarena/
├── index.html                   # Clean modular entry point (~550-line HTML body)
├── Devarena_code.html           # Modular application root
├── Devarena_code_bundle.html    # Standalone single-file distribution (all-in-one)
├── build.js                     # Zero-dependency build, verification & bundle runner
├── README.md                    # Project documentation
│
├── css/                         # Distinct, scoped stylesheets
│   ├── main.css                 # Studio layout, themes (dark/light), editor gutter, memory boxes
│   ├── flowchart.css            # ISO 5807 SVG flowchart rules & orthogonal connectors
│   ├── pvm.css                  # Python Virtual Machine conveyor pipeline & CPU dials
│   ├── visualizer.css           # Data structures (bubble matrix, stack, queue, graph ripples)
│   └── modals.css               # Predictor quiz modal & CBSE print stylesheets
│
└── js/                          # Decoupled JavaScript modules
    ├── utils.js                 # HTML escaping & string utilities
    ├── terminology.js           # CBSE Concept Master (progressive dual-mode terms)
    ├── lexer.js                 # Python tokenizer with indentation stack & f-strings
    ├── parser.js                # Recursive-descent AST parser
    ├── interpreter.js           # Tree-walking step engine & memory heap model
    ├── presets.js               # 15 CBSE curriculum algorithm presets
    ├── flowchart.js             # Vector SVG layout engine & orthogonal router
    ├── visualizer.js            # Bubble matrix pass, stack, queue, graph BFS/DFS
    ├── ui.js                    # UI controller, playback runner & scrubber
    ├── challenge.js             # Predictor challenge modal quiz generator
    ├── lab-record.js            # CBSE Lab Practical journal exporter
    ├── tests.js                 # CBSE Golden Trace test suite (?test=1)
    └── app.js                   # Application lifecycle & global exports
```

---

## 🚀 Quick Start Guide

### 1. Direct Browser (No Server Required)
Simply double-click or open `Devarena_code.html` directly in your web browser:
```bash
google-chrome Devarena_code.html
# or
xdg-open Devarena_code.html
```

### 2. Local HTTP Server
```bash
python3 -m http.server 8000
```
Then visit:
- **Application**: [http://localhost:8000/Devarena_code.html](http://localhost:8000/Devarena_code.html)
- **Golden Test Suite**: [http://localhost:8000/Devarena_code.html?test=1](http://localhost:8000/Devarena_code.html?test=1)

### 3. Run Build & Verification Suite
```bash
node build.js
```
Runs all 13 CBSE Golden Trace tests, validates CSS syntax, tests all 15 presets, and builds `Devarena_code_bundle.html`.

---

## 🧪 CBSE Golden Trace Tests

| # | Test Case | Target Semantics | Status |
|---|---|---|:---:|
| 1 | Base / Tax / Discount | Arithmetic precedence & state mutation (`final_price = 110`) | ✅ PASS |
| 2 | For Loop `range(1, 4)` | Range iteration sequence & accumulation (`sum = 6`) | ✅ PASS |
| 3 | If / Elif / Else | Branch condition selectivity (`grade = "B"`) | ✅ PASS |
| 4 | Recursion `fact(4)` | Call stack frame creation & unwinding (`fact(4) = 24`) | ✅ PASS |
| 5 | Infinite Loop Guard | Safety threshold capping runaway loops at 2,000 steps | ✅ PASS |
| 6 | `ZeroDivisionError` | Friendly diagnostic error message generation | ✅ PASS |
| 7 | `NameError` | Catches uninitialized variable access | ✅ PASS |
| 8 | List Heap Aliasing | Verifies pointer identity for shared list references (`a = b`) | ✅ PASS |
| 9 | Binary Search | Logarithmic search algorithm locating target at index 3 | ✅ PASS |
| 10| Stack (LIFO) | Push, pop, and peek operations (`popped = 30`, `len = 2`) | ✅ PASS |
| 11| Bubble Sort | Complete array sort: `[-34, -11, 2, 6, 18, 32, 68]` | ✅ PASS |
| 12| Graph BFS | Level-order queue traversal: `[0, 1, 2, 3, 4, 5, 6, 7]` | ✅ PASS |
| 13| Graph DFS | Depth-first search with backtracking: `[0, 1, 4, 5, 2, 6, 3, 7]` | ✅ PASS |

---

## 📜 License
MIT License. Created for educators, students, and curriculum developers.
