/**
 * DevArena Studio - Codebase Architecture & File Directory PDF Generator
 * scripts/generate_codebase_directory_pdf.js
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');
const MD_PATH = path.join(DOCS_DIR, 'DEVARENA_CODEBASE_ARCHITECTURE_AND_FILE_DIRECTORY.md');
const HTML_PATH = path.join(DOCS_DIR, 'DEVARENA_CODEBASE_ARCHITECTURE_AND_FILE_DIRECTORY.html');
const PDF_PATH = path.join(DOCS_DIR, 'DEVARENA_CODEBASE_ARCHITECTURE_AND_FILE_DIRECTORY.pdf');
const ARTIFACT_DIR = '/home/suraj/.gemini/antigravity-cli/brain/9936eb4d-ecdc-4e52-91bf-a5979b8a8f20';

if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });

const MARKDOWN_CONTENT = `# DevArena Studio: Codebase Architecture & Complete File Directory

> **Comprehensive Technical Reference Manual**: Detailing the structural role, internal mechanisms, and interactions of every file across the DevArena Studio codebase.

---

## 1. System Architecture Overview & Data Flow

DevArena Studio is organized as a decoupled, multi-tier visual execution platform. The system operates on a **Single-Source Normalized Snapshot Protocol**, ensuring the UI visualizers never care which engine executed the student's Python code.

\`\`\`mermaid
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
\`\`\`

---

## 2. Core Execution Engines & Parsers (\`js/\`)

These modules constitute the runtime foundation responsible for compiling and executing student code:

| File Name | Functional Scope & Architectural Role |
| :--- | :--- |
| **\`js/lexer.js\`** | **Tokenizer / Lexical Analyzer**: Scans raw Python code string into discrete tokens (keywords \`for\`, \`while\`, \`if\`, \`try\`, \`except\`, identifiers, operators, numerical literals, string literals, and indentation markers). Enforces Python-style indentation tracking with explicit \`INDENT\` and \`DEDENT\` tokens. |
| **\`js/parser.js\`** | **Recursive-Descent Parser**: Consumes tokens emitted by \`lexer.js\` and constructs a structured Python **Abstract Syntax Tree (AST)**. Implements grammar nodes for \`AssignStmt\`, \`AugAssignStmt\`, \`ForStmt\`, \`WhileStmt\`, \`IfStmt\`, \`TryStmt\`, and \`FunctionDef\`. Handles operator precedence and expression parsing. |
| **\`js/interpreter.js\`** | **Tier 1: Instant Engine**: Traverses the AST in pure JavaScript. Runs in **< 2 milliseconds**, maintains the virtual symbol table, tracks variable mutations, executes loop iterations, handles function frames, and records step-by-step **Snapshot** objects for time-travel timeline scrubbing. Implements infinite-loop threshold safety caps (2,000 steps). |
| **\`js/engine-real-python.js\`** | **Real Python Engine Coordinator**: Main-thread JavaScript controller that communicates with the Pyodide Web Worker. Manages worker spawning, message streaming, loading progress tracking, stdin queue pre-collection, and the **hard 3.0-second watchdog timer** that kills runaway threads. |
| **\`js/pyodide-worker.js\`** | **Tier 2: Background Web Worker**: Runs Pyodide (WASM CPython 3.14) in an isolated background thread. Auto-loads scientific packages (\`pandas\`, \`matplotlib\`, \`numpy\`) and executes the \`tracer.py\` harness. |

---

## 3. CPython 3.14 Backend & Tracing (\`tracer.py\`, Root Files)

These files execute inside the WebAssembly runtime to capture real CPython internal states:

| File Name | Functional Scope & Architectural Role |
| :--- | :--- |
| **\`tracer.py\`** | **The Core Introspection Engine**: Hooks directly into CPython's execution engine via \`sys.settrace\` to record line-by-line executions, local symbol tables (\`frame.f_locals\`), and call stack frames without altering user code. Configures Matplotlib's headless \`FigureCanvasAgg\` backend to capture charts into Base64 PNG URLs, detects Pandas \`DataFrame\` objects to extract \`shape\` and \`columns\`, and synthesizes CBSE exam step explanations. |
| **\`test_tracer.py\`** | **Python Unit Tests**: Standalone test suite verifying that \`tracer.py\` accurately traces assignments, loops, function returns, exceptions, list aliasing, and Pandas data structures. |
| **\`test_worker_lifecycle.js\`** | **Worker Stress Tests**: Tests Web Worker initialization, message passing, watchdog timeouts, and graceful recovery from infinite loops. |
| **\`serve.py\`** | **Zero-Dependency Local HTTP Server**: Lightweight Python development server configured with \`Cross-Origin-Opener-Policy: same-origin\` (COOP) and \`Cross-Origin-Embedder-Policy: require-corp\` (COEP) headers required by WebAssembly. |

---

## 4. Visualizers, Flowcharts & UI Coordination (\`js/\`, \`css/\`)

These files manage user interaction, layout responsiveness, and 60 FPS animations:

| File Name | Functional Scope & Architectural Role |
| :--- | :--- |
| **\`js/ui.js\`** | **Master UI Controller**: Coordinates the code editor, time-travel player controls, scrubber slider, speed dropdown, Memory Boxes rendering, STDOUT terminal rendering, CBSE Blackboard Trace Table, and fullscreen \`Present\` mode. |
| **\`js/visualizer.js\`** | **Visualizer Core & Plugin Host**: Manages algorithm visualizer panels, canvas coordinate systems, and generic memory/trace renderers. Dispatches execution to active animation plugins. |
| **\`js/animations.js\`** | **14 Custom Animation Plugins**: Auto-compiled registry of dedicated algorithm visualizers (Binary Search pointer tracking, Bubble/Selection/Quick/Merge Sort array bars, Graph BFS/DFS node networks). |
| **\`js/flowchart.js\`** | **Live SVG Flowchart Engine**: Converts the AST into an interactive vector graphic diagram. Dynamically animates the \`.active-flow-node\` glow on the executing statement as the scrubber advances. |
| **\`js/app.js\`** | **Application Entrypoint**: Boots up the application on \`DOMContentLoaded\`, binds keyboard shortcuts (\`Ctrl+Enter\`, \`Space\`, \`←\`, \`→\`), connects buttons, and checks URL parameters (e.g. \`?test=1\`). |
| **\`js/utils.js\`** | **Helper Utilities**: Common sanitization functions (\`escapeHtml\`), number formatters, and DOM query helpers. |

### Stylesheet Architecture (\`css/\`)
- **\`css/main.css\`**: Global layout, editor gutters, dark/light themes, memory boxes, monospace \`#console-output\`, and story cards.
- **\`css/visualizer.css\`**: Styles for sorting array bars, graph nodes, binary search pointer badges, and animations.
- **\`css/flowchart.css\`**: SVG node layouts, connector arrows, decision diamonds, and cyan active glow pulses.
- **\`css/pvm.css\`**: Virtual Machine bytecode list, opcode pills, and operand tray stack.
- **\`css/modals.css\`**: Dialog styling for Lab Record, Concept Bridge, Predictor Quiz, and Help guides.

---

## 5. Curriculum Content, Presets & Pedagogy (\`js/\`, \`presets/\`, \`pyqs/\`)

These files contain educational content and board-exam specific tools:

| File Name | Functional Scope & Architectural Role |
| :--- | :--- |
| **\`js/presets.js\`** | **Compiled Presets Registry**: Auto-compiled bundle of all **26 syllabus presets** (Core, Algorithms, Data Structures, IP) with their source code and metadata. |
| **\`presets/\`** | **Modular Preset Directories**: Contains 26 standalone folders (\`code.py\`, \`meta.json\`, \`animation.js\`) organized under \`core/\`, \`algorithms/\`, \`data_structures/\`, and \`ip/\`. |
| **\`js/terminology.js\`** | **Dual-Vocabulary Dictionary**: Maps everyday friendly analogies (e.g., *labeled sticky notes on storage boxes*) to official CBSE Board Exam technical phrasing (*bound identifier to symbol table*). |
| **\`js/challenge.js\`** | **🎯 Exam Predictor Engine**: Powers the output prediction quiz modal, testing students on *"What will this code print?"* with immediate evaluation. |
| **\`js/lab-record.js\`** | **📋 CBSE Lab Record Generator**: Formats and exports practical lab sheets with Aim, Algorithm, Code, and Verified Output ready for printing. |
| **\`js/pyq-data.js\`** | **📝 CBSE PYQs Dataset**: Archive of authentic previous year board exam dry-run questions. |
| **\`js/interview-data.js\`** | **💼 Interview Questions Hub**: Curated coding interview patterns (Two Pointers, Sliding Window, Monotonic Stack, Graphs) with progressive hints and optimal solutions. |
| **\`js/case-data.js\`** | **🧩 Case-Based Scenarios**: Real-world curriculum case studies and practical application exercises. |
| **\`js/tests.js\`** | **19 Golden Trace Tests**: Automated regression test suite verifying algorithms (Bubble/Quick/Merge Sort, BFS/DFS, recursion, aliasing, math fidelity). |

---

## 6. Build, Bundling & Distribution Files (\`build.js\`, \`dist/\`, Root HTML)

These files package DevArena Studio into a self-contained offline application:

| File / Directory | Functional Scope & Architectural Role |
| :--- | :--- |
| **\`build.js\`** | **The Master Bundler Pipeline**: Compiles presets, verifies CSS brace balance, executes all 19 Golden Tests on developer source and obfuscated code, and inlines all assets into standalone bundles. |
| **\`dist/index.html\`** | **Production Distribution Bundle**: Fully self-contained, single-file HTML version containing inlined CSS, obfuscated JS, and all 26 presets. Works offline via \`file://\`. |
| **\`dist/devarena.bundle.protected.js\`** | **Obfuscated Core Payload**: Scrambled, tamper-resistant bundle of the proprietary AST interpreter and visualizer logic. |
| **\`index.html\`** | **Developer Entrypoint**: Main modular HTML file loading individual stylesheets and scripts for local editing and debugging. |
| **\`devarena-dryrun.bundle.html\`** | **Self-Contained Dry-Run Bundle**: Standalone single-file bundle packaged specifically for dry-run visualization. |
| **\`scripts/\`** | **Automation & Test Tooling**: Build-time scripts including \`compile_presets.js\`, headless CDP browser tests, and PDF generators. |
| **\`vendor/\`** | **Offline WASM Dependencies**: Pre-cached Pyodide runtime wheels and WebAssembly binaries. |
| **\`docs/\`** | **Documentation & Whitepapers**: Architectural specifications, developer preset workflows, and generated PDF handbooks. |

---

## 7. Architectural Guarantees & Verification Summary

Every code modification to the file tree is validated through three strict continuous verification gates:

1. **Syntax & CSS Brace Balancing**: \`build.js\` verifies that all 5 stylesheets maintain identical open and closing curly braces (\`diff = 0\`).
2. **19 Golden Trace Tests**: Tests algorithm execution against deterministic trace expectations in pure Node.js before emitting distribution bundles.
3. **26 Standalone Preset Verification**: Headless Chromium verifies that all 26 curriculum presets load and run flawlessly in \`dist/index.html\` under the offline \`file://\` protocol with zero console exceptions.
`;

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatInline(str) {
  return str
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="doc-link">$1</a>');
}

function renderMermaidSvg() {
  return `
    <div class="diagram-box">
      <div class="diagram-title">Figure 1.1: Complete Subsystem Architecture &amp; Data Flow</div>
      <svg viewBox="0 0 760 300" class="diagram-svg">
        <!-- Input -->
        <rect x="250" y="10" width="260" height="34" rx="5" fill="#1e2227" stroke="#3b82f6" stroke-width="1.5"/>
        <text x="380" y="32" fill="#93c5fd" font-size="11" font-weight="700" text-anchor="middle">Student Python Code (main.py)</text>

        <path d="M 380 44 L 380 65" stroke="#3b82f6" stroke-width="2" marker-end="url(#arrow-blue)"/>

        <!-- Router -->
        <rect x="230" y="65" width="300" height="32" rx="5" fill="#282c34" stroke="#f59e0b" stroke-width="1.5"/>
        <text x="380" y="85" fill="#fbbf24" font-size="10.5" font-weight="700" text-anchor="middle">Router: Imports pandas / matplotlib / datetime?</text>

        <!-- Diverging Paths -->
        <path d="M 280 97 L 180 125" stroke="#f59e0b" stroke-width="2" marker-end="url(#arrow-amber)"/>
        <text x="175" y="112" fill="#9ca3af" font-size="9">Standard CS (083)</text>
        
        <path d="M 480 97 L 580 125" stroke="#3b82f6" stroke-width="2" marker-end="url(#arrow-blue)"/>
        <text x="545" y="112" fill="#9ca3af" font-size="9">Data Science / IP (065)</text>

        <!-- Tier 1 Box -->
        <rect x="10" y="125" width="350" height="65" rx="6" fill="#1b2028" stroke="#f59e0b" stroke-width="1.5"/>
        <text x="25" y="143" fill="#fbbf24" font-size="10" font-weight="700">TIER 1: INSTANT JS AST ENGINE (&lt;2 ms)</text>
        <rect x="25" y="152" width="95" height="24" rx="4" fill="#282c34" stroke="#4b5563"/>
        <text x="72" y="168" fill="#d1d5db" font-size="9" text-anchor="middle">lexer.js</text>
        <rect x="135" y="152" width="95" height="24" rx="4" fill="#282c34" stroke="#4b5563"/>
        <text x="182" y="168" fill="#d1d5db" font-size="9" text-anchor="middle">parser.js</text>
        <rect x="245" y="152" width="100" height="24" rx="4" fill="#282c34" stroke="#4b5563"/>
        <text x="295" y="168" fill="#d1d5db" font-size="9" text-anchor="middle">interpreter.js</text>

        <!-- Tier 2 Box -->
        <rect x="400" y="125" width="350" height="65" rx="6" fill="#1a2233" stroke="#3b82f6" stroke-width="1.5"/>
        <text x="415" y="143" fill="#60a5fa" font-size="10" font-weight="700">TIER 2: REAL CPYTHON 3.14 (WASM WORKER)</text>
        <rect x="415" y="152" width="155" height="24" rx="4" fill="#282c34" stroke="#3b82f6"/>
        <text x="492" y="168" fill="#93c5fd" font-size="9" text-anchor="middle">pyodide-worker.js</text>
        <rect x="585" y="152" width="150" height="24" rx="4" fill="#282c34" stroke="#10b981"/>
        <text x="660" y="168" fill="#6ee7b7" font-size="9" text-anchor="middle">tracer.py (settrace)</text>

        <!-- Converge onto Protocol -->
        <path d="M 185 190 L 330 220" stroke="#f59e0b" stroke-width="2"/>
        <path d="M 575 190 L 430 220" stroke="#3b82f6" stroke-width="2"/>

        <rect x="200" y="215" width="360" height="30" rx="5" fill="#1e2227" stroke="#10b981" stroke-width="1.5"/>
        <text x="380" y="234" fill="#34d399" font-size="10.5" font-weight="700" text-anchor="middle">UNIFIED SNAPSHOT PROTOCOL CONTRACT</text>

        <!-- Arrows to Visualizers -->
        <path d="M 380 245 L 380 262" stroke="#10b981" stroke-width="2" marker-end="url(#arrow-green)"/>

        <!-- Visualizers Output -->
        <rect x="10" y="262" width="740" height="32" rx="5" fill="#1e293b" stroke="#334155"/>
        <text x="80" y="282" fill="#cbd5e1" font-size="9.5" text-anchor="middle">Memory Boxes</text>
        <text x="230" y="282" fill="#cbd5e1" font-size="9.5" text-anchor="middle">CBSE Trace Table</text>
        <text x="380" y="282" fill="#cbd5e1" font-size="9.5" text-anchor="middle">Live SVG Flowchart</text>
        <text x="530" y="282" fill="#cbd5e1" font-size="9.5" text-anchor="middle">14 Animation Plugins</text>
        <text x="670" y="282" fill="#cbd5e1" font-size="9.5" text-anchor="middle">STDOUT Console</text>

        <defs>
          <marker id="arrow-amber" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#f59e0b"/>
          </marker>
          <marker id="arrow-blue" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#3b82f6"/>
          </marker>
          <marker id="arrow-green" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#10b981"/>
          </marker>
        </defs>
      </svg>
    </div>`;
}

function markdownToHtml(md) {
  const lines = md.split('\n');
  let html = [];
  let inCodeBlock = false;
  let codeLang = '';
  let inTable = false;
  let tableHeaderParsed = false;
  let inList = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    if (line.startsWith('```')) {
      if (inCodeBlock) {
        if (codeLang === 'mermaid') {
          html.push(renderMermaidSvg());
        }
        inCodeBlock = false;
        codeLang = '';
      } else {
        inCodeBlock = true;
        codeLang = line.replace('```', '').trim();
      }
      continue;
    }

    if (inCodeBlock) continue;

    // Tables
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      if (!inTable) {
        inTable = true;
        tableHeaderParsed = false;
        html.push('<div class="table-wrap"><table class="doc-table">');
      }
      const cells = line.split('|').slice(1, -1).map(c => c.trim());
      if (cells.every(c => /^:?-+:?$/.test(c))) {
        tableHeaderParsed = true;
        continue;
      }
      if (!tableHeaderParsed) {
        html.push('<thead><tr>' + cells.map(c => `<th>${formatInline(c)}</th>`).join('') + '</tr></thead><tbody>');
      } else {
        html.push('<tr>' + cells.map(c => `<td>${formatInline(c)}</td>`).join('') + '</tr>');
      }
      continue;
    } else if (inTable) {
      inTable = false;
      html.push('</tbody></table></div>');
    }

    // Unordered lists
    if (/^\s*[-*]\s+/.test(line)) {
      if (!inList) {
        inList = true;
        html.push('<ul class="doc-list">');
      }
      const itemText = line.replace(/^\s*[-*]\s+/, '');
      html.push(`<li>${formatInline(itemText)}</li>`);
      continue;
    } else if (inList && !/^\s*[-*]\s+/.test(line) && line.trim() === '') {
      inList = false;
      html.push('</ul>');
    }

    // Headers
    if (line.startsWith('# ')) {
      html.push(`<h1 class="doc-title">${formatInline(line.substring(2))}</h1>`);
    } else if (line.startsWith('## ')) {
      const title = line.substring(3);
      html.push(`<h2 class="doc-h2">${formatInline(title)}</h2>`);
    } else if (line.startsWith('### ')) {
      html.push(`<h3 class="doc-h3">${formatInline(line.substring(4))}</h3>`);
    } else if (line.startsWith('> ')) {
      html.push(`<blockquote class="doc-quote">${formatInline(line.substring(2))}</blockquote>`);
    } else if (line.startsWith('---')) {
      html.push('<hr class="doc-divider"/>');
    } else if (line.trim().length > 0) {
      html.push(`<p class="doc-p">${formatInline(line)}</p>`);
    }
  }

  if (inTable) html.push('</tbody></table></div>');
  if (inList) html.push('</ul>');

  return html.join('\n');
}

function generateHtmlDocument(contentHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>DevArena Studio — Complete Codebase Architecture & File Directory</title>
  <style>
    @page {
      size: A4;
      margin: 15mm 13mm 15mm 13mm;
    }

    * { box-sizing: border-box; }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 9.2pt;
      line-height: 1.5;
      color: #1f2937;
      background: #ffffff;
      margin: 0;
      padding: 0;
    }

    .cover-card {
      background: linear-gradient(135deg, #090d16 0%, #1e293b 100%);
      color: #ffffff;
      border-radius: 8px;
      padding: 22px 24px;
      margin-bottom: 20px;
      border: 1px solid #334155;
      page-break-after: avoid;
    }

    .cover-badge-row {
      display: flex;
      gap: 8px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }

    .badge {
      display: inline-block;
      font-size: 7.2pt;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      padding: 3px 8px;
      border-radius: 4px;
    }
    .badge-blue   { background: #38bdf8; color: #090d16; }
    .badge-green  { background: #10b981; color: #ffffff; }
    .badge-amber  { background: #f59e0b; color: #090d16; }
    .badge-purple { background: #a855f7; color: #ffffff; }

    .cover-title {
      font-size: 20pt;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin: 0 0 6px 0;
      color: #f8fafc;
    }

    .cover-subtitle {
      font-size: 10pt;
      color: #94a3b8;
      margin: 0 0 14px 0;
      line-height: 1.4;
    }

    .cover-meta {
      display: flex;
      gap: 18px;
      font-size: 7.8pt;
      color: #cbd5e1;
      border-top: 1px solid #334155;
      padding-top: 10px;
      flex-wrap: wrap;
    }

    .cover-meta strong { color: #38bdf8; }

    .doc-h2 {
      font-size: 12.5pt;
      font-weight: 800;
      color: #0f172a;
      border-bottom: 2px solid #0284c7;
      padding-bottom: 4px;
      margin-top: 22px;
      margin-bottom: 10px;
      page-break-after: avoid;
    }

    .doc-h3 {
      font-size: 10.2pt;
      font-weight: 700;
      color: #1e293b;
      margin-top: 14px;
      margin-bottom: 6px;
      page-break-after: avoid;
    }

    .doc-p {
      margin: 0 0 8px 0;
      text-align: justify;
    }

    .doc-quote {
      border-left: 3.5px solid #0284c7;
      background: #f8fafc;
      margin: 10px 0;
      padding: 8px 12px;
      font-size: 8.8pt;
      color: #475569;
      font-style: italic;
      border-radius: 0 4px 4px 0;
    }

    .doc-divider {
      border: 0;
      border-top: 1px solid #e2e8f0;
      margin: 16px 0;
    }

    .doc-list {
      margin: 0 0 10px 0;
      padding-left: 20px;
    }

    .doc-list li {
      margin-bottom: 3px;
      line-height: 1.45;
    }

    .inline-code {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 8.3pt;
      background: #f1f5f9;
      color: #0369a1;
      padding: 1.5px 5px;
      border-radius: 3px;
      border: 1px solid #e2e8f0;
    }

    .table-wrap {
      margin: 10px 0;
      page-break-inside: avoid;
    }

    .doc-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.2pt;
      text-align: left;
    }

    .doc-table th {
      background: #0f172a;
      color: #f8fafc;
      font-weight: 700;
      padding: 6px 9px;
      border: 1px solid #334155;
    }

    .doc-table td {
      padding: 6px 9px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
      line-height: 1.4;
    }

    .doc-table tr:nth-child(even) td {
      background: #f8fafc;
    }

    .diagram-box {
      background: #181c22;
      border: 1px solid #2d333b;
      border-radius: 8px;
      padding: 12px;
      margin: 14px 0;
      page-break-inside: avoid;
    }

    .diagram-title {
      font-size: 8.2pt;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 6px;
      text-align: center;
    }

    .diagram-svg {
      width: 100%;
      height: auto;
      display: block;
    }
  </style>
</head>
<body>
  <div class="cover-card">
    <div class="cover-badge-row">
      <span class="badge badge-blue">Codebase Architecture</span>
      <span class="badge badge-green">Complete File Directory</span>
      <span class="badge badge-amber">Subsystem Mapping</span>
      <span class="badge badge-purple">Production Verified</span>
    </div>
    <h1 class="cover-title">DevArena Studio</h1>
    <div class="cover-subtitle">Complete Codebase Architecture, File-by-File Directory Mapping &amp; Subsystem Reference</div>
    <div class="cover-meta">
      <span><strong>Document:</strong> CODEBASE-DIRECTORY-2026</span>
      <span><strong>Root Directory:</strong> /home/suraj/Devarena_code</span>
      <span><strong>Total Presets:</strong> 26 Modular Presets</span>
      <span><strong>Total Plugins:</strong> 14 Animation Plugins</span>
    </div>
  </div>

  ${contentHtml}
</body>
</html>`;
}

async function main() {
  console.log('1. Writing Markdown to:', MD_PATH);
  fs.writeFileSync(MD_PATH, MARKDOWN_CONTENT, 'utf8');
  console.log(`   ✓ Markdown written (${(MARKDOWN_CONTENT.length / 1024).toFixed(1)} KB)`);

  console.log('2. Converting Markdown to HTML...');
  const htmlBody = markdownToHtml(MARKDOWN_CONTENT);
  const fullHtml = generateHtmlDocument(htmlBody);
  fs.writeFileSync(HTML_PATH, fullHtml, 'utf8');
  console.log(`   ✓ HTML generated at: ${HTML_PATH}`);

  console.log('3. Starting temporary HTTP Server...');
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fullHtml);
  });

  const PORT = 8371;
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  console.log(`   ✓ Serving on http://127.0.0.1:${PORT}`);

  console.log('4. Launching Headless Chromium for Vector PDF...');
  const CDP_PORT = 9499;
  const chrome = spawn('chromium', [
    `--remote-debugging-port=${CDP_PORT}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage'
  ], { stdio: 'ignore' });

  let wsUrl = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 200));
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' });
      if (res.ok) {
        const info = await res.json();
        wsUrl = info.webSocketDebuggerUrl;
        break;
      }
    } catch (e) {}
  }

  if (!wsUrl) throw new Error('Could not connect to Chromium via CDP');

  const ws = new WebSocket(wsUrl);
  let msgId = 0;
  const callbacks = new Map();

  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id && callbacks.has(data.id)) {
        const { resolve, reject } = callbacks.get(data.id);
        callbacks.delete(data.id);
        if (data.error) reject(new Error(data.error.message || JSON.stringify(data.error)));
        else resolve(data.result);
      }
    };
  });

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++msgId;
      callbacks.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  try {
    await send('Page.enable');
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    await new Promise(r => setTimeout(r, 1200));

    console.log('5. Generating Vector A4 PDF via Page.printToPDF...');
    const pdfRes = await send('Page.printToPDF', {
      printBackground: true,
      paperWidth: 8.27,   // A4 inches
      paperHeight: 11.69, // A4 inches
      marginTop: 0.5,
      marginBottom: 0.6,
      marginLeft: 0.45,
      marginRight: 0.45,
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="font-family: -apple-system, sans-serif; font-size: 7.5pt; color: #94a3b8; width: 100%; display: flex; justify-content: space-between; padding: 0 25px;">
          <span>DevArena Studio — Complete Codebase Architecture &amp; File Directory</span>
          <span>Technical Reference Manual</span>
        </div>
      `,
      footerTemplate: `
        <div style="font-family: -apple-system, sans-serif; font-size: 7.5pt; color: #94a3b8; width: 100%; display: flex; justify-content: space-between; padding: 0 25px;">
          <span>Target: CBSE CS (083) / IP (065)</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>
      `,
      preferCSSPageSize: false
    });

    const pdfBuffer = Buffer.from(pdfRes.data, 'base64');
    fs.writeFileSync(PDF_PATH, pdfBuffer);
    console.log(`   ✓ PDF saved to: ${PDF_PATH} (${(pdfBuffer.length / 1024).toFixed(1)} KB)`);

    if (fs.existsSync(ARTIFACT_DIR)) {
      const artifactPdfPath = path.join(ARTIFACT_DIR, 'DEVARENA_CODEBASE_ARCHITECTURE_AND_FILE_DIRECTORY.pdf');
      fs.writeFileSync(artifactPdfPath, pdfBuffer);
      console.log(`   ✓ PDF copied to artifact directory: ${artifactPdfPath}`);
    }

    console.log('\n========================================================');
    console.log(' SUCCESS: Codebase Architecture Directory PDF Generated!');
    console.log('========================================================');

  } finally {
    ws.close();
    chrome.kill('SIGKILL');
    server.close();
  }
}

main().catch(err => {
  console.error('FAILED:', err);
  process.exit(1);
});
