/**
 * DevArena Studio - Technical Architecture PDF Generator
 * scripts/generate_architecture_pdf.js
 * 
 * Converts docs/REAL_PYTHON_COMPILER_TECHNICAL_ARCHITECTURE.md into a 
 * publication-grade, beautifully styled PDF whitepaper using Headless Chromium.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');
const MD_PATH = path.join(DOCS_DIR, 'REAL_PYTHON_COMPILER_TECHNICAL_ARCHITECTURE.md');
const HTML_PATH = path.join(DOCS_DIR, 'REAL_PYTHON_COMPILER_TECHNICAL_ARCHITECTURE.html');
const PDF_PATH = path.join(DOCS_DIR, 'REAL_PYTHON_COMPILER_TECHNICAL_ARCHITECTURE.pdf');
const ARTIFACT_DIR = '/home/suraj/.gemini/antigravity-cli/brain/9936eb4d-ecdc-4e52-91bf-a5979b8a8f20';

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function highlightCode(code, lang) {
  let esc = escapeHtml(code);
  
  if (lang === 'typescript' || lang === 'javascript' || lang === 'js' || lang === 'ts') {
    esc = esc
      .replace(/(\/\/.*$)/gm, '<span class="tok-comment">$1</span>')
      .replace(/\b(interface|type|class|function|const|let|var|return|if|else|while|for|try|catch|throw|new|async|await|import|export|from|extends|implements|true|false|null|undefined)\b/g, '<span class="tok-keyword">$1</span>')
      .replace(/\b(string|number|boolean|any|void|Record|Array|Map|Set|Promise|Snapshot|ValueObject|CallFrame|BranchCondition|BytecodeInstruction|ErrorInfo|DictEntry)\b/g, '<span class="tok-type">$1</span>')
      .replace(/('[^']*'|"[^"]*"|`[^`]*`)/g, '<span class="tok-string">$1</span>');
  } else if (lang === 'python' || lang === 'py') {
    esc = esc
      .replace(/(#.*$)/gm, '<span class="tok-comment">$1</span>')
      .replace(/\b(def|class|return|if|elif|else|while|for|in|try|except|finally|raise|import|from|as|with|pass|break|continue|True|False|None|self|is|not|and|or)\b/g, '<span class="tok-keyword">$1</span>')
      .replace(/\b(int|float|str|bool|list|dict|tuple|set|ast|sys|dis|io|time)\b/g, '<span class="tok-type">$1</span>')
      .replace(/('[^']*'|"[^"]*"|"""[\s\S]*?""")/g, '<span class="tok-string">$1</span>');
  }
  return esc;
}

// Convert Markdown to clean HTML
function markdownToHtml(md) {
  const lines = md.split('\n');
  let html = [];
  let inCodeBlock = false;
  let codeLang = '';
  let codeBuffer = [];
  let inTable = false;
  let tableHeaderParsed = false;
  let inList = false;
  let inOrderedList = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Code blocks
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        // End code block
        const codeText = codeBuffer.join('\n');
        if (codeLang === 'mermaid') {
          html.push(renderMermaidSvg(codeText));
        } else {
          html.push(`<pre class="code-block" data-lang="${codeLang}"><code>${highlightCode(codeText, codeLang)}</code></pre>`);
        }
        inCodeBlock = false;
        codeBuffer = [];
        codeLang = '';
      } else {
        // Start code block
        inCodeBlock = true;
        codeLang = line.replace('```', '').trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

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

    // Ordered lists
    if (/^\s*\d+\.\s+/.test(line)) {
      if (!inOrderedList) {
        inOrderedList = true;
        html.push('<ol class="doc-olist">');
      }
      const itemText = line.replace(/^\s*\d+\.\s+/, '');
      html.push(`<li>${formatInline(itemText)}</li>`);
      continue;
    } else if (inOrderedList && !/^\s*\d+\.\s+/.test(line) && line.trim() === '') {
      inOrderedList = false;
      html.push('</ol>');
    }

    // Headers
    if (line.startsWith('# ')) {
      html.push(`<h1 class="doc-title">${formatInline(line.substring(2))}</h1>`);
    } else if (line.startsWith('## ')) {
      const title = line.substring(3);
      const id = title.toLowerCase().replace(/[^\w]+/g, '-');
      html.push(`<h2 class="doc-h2" id="${id}"><span class="h2-num"></span>${formatInline(title)}</h2>`);
    } else if (line.startsWith('### ')) {
      html.push(`<h3 class="doc-h3">${formatInline(line.substring(4))}</h3>`);
    } else if (line.startsWith('#### ')) {
      html.push(`<h4 class="doc-h4">${formatInline(line.substring(5))}</h4>`);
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
  if (inOrderedList) html.push('</ol>');

  return html.join('\n');
}

function formatInline(text) {
  let res = escapeHtml(text);
  // Bold
  res = res.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  // Italic
  res = res.replace(/\*(.*?)\*/g, '<em>$1</em>');
  // Inline code
  res = res.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
  // Links
  res = res.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="doc-link">$1</a>');
  // Math inline
  res = res.replace(/\$([^$]+)\$/g, '<span class="doc-math">$1</span>');
  return res;
}

// Convert Mermaid diagrams into clean, styled inline SVG for vector print
function renderMermaidSvg(mermaidText) {
  if (mermaidText.includes('Dual-Engine') || mermaidText.includes('UI_Visualizers')) {
    // Dual Engine Diagram SVG
    return `
    <div class="diagram-box">
      <div class="diagram-title">Figure 1.1: Dual-Engine Architectural Topology & Data Flow</div>
      <svg viewBox="0 0 760 270" class="diagram-svg">
        <!-- Main Thread Box -->
        <rect x="10" y="10" width="740" height="75" rx="8" fill="#1e2227" stroke="#3b82f6" stroke-width="1.5"/>
        <text x="25" y="30" fill="#60a5fa" font-size="11" font-weight="700" letter-spacing="1">MAIN UI THREAD (BROWSER 60 FPS)</text>
        <rect x="25" y="42" width="160" height="32" rx="4" fill="#282c34" stroke="#4b5563"/>
        <text x="105" y="62" fill="#e5e7eb" font-size="11" text-anchor="middle" font-weight="600">Code Editor (Monaco)</text>
        
        <rect x="215" y="42" width="180" height="32" rx="4" fill="#282c34" stroke="#f59e0b"/>
        <text x="305" y="62" fill="#fbbf24" font-size="11" text-anchor="middle" font-weight="600">Toggle [⚡ Instant | 🐍 Real]</text>
        
        <rect x="425" y="42" width="310" height="32" rx="4" fill="#282c34" stroke="#10b981"/>
        <text x="580" y="62" fill="#34d399" font-size="11" text-anchor="middle" font-weight="600">Visualizers (Blackboard, Memory, Flowchart, PVM)</text>

        <!-- Arrows Down -->
        <path d="M 270 74 L 270 120" stroke="#f59e0b" stroke-width="2" marker-end="url(#arrow-amber)"/>
        <text x="220" y="102" fill="#9ca3af" font-size="10">Instant Path</text>
        
        <path d="M 340 74 L 340 120" stroke="#3b82f6" stroke-width="2" marker-end="url(#arrow-blue)"/>
        <text x="350" y="102" fill="#9ca3af" font-size="10">Real Python Path</text>

        <!-- Engine 1 Box -->
        <rect x="10" y="125" width="350" height="135" rx="8" fill="#1b2028" stroke="#f59e0b" stroke-width="1.5"/>
        <text x="25" y="145" fill="#fbbf24" font-size="11" font-weight="700">ENGINE 1: INSTANT JS AST ENGINE (&lt;5 ms)</text>
        <rect x="25" y="158" width="95" height="30" rx="4" fill="#282c34" stroke="#4b5563"/>
        <text x="72" y="177" fill="#d1d5db" font-size="10" text-anchor="middle">lexer.js</text>
        <rect x="135" y="158" width="95" height="30" rx="4" fill="#282c34" stroke="#4b5563"/>
        <text x="182" y="177" fill="#d1d5db" font-size="10" text-anchor="middle">parser.js</text>
        <rect x="245" y="158" width="100" height="30" rx="4" fill="#282c34" stroke="#4b5563"/>
        <text x="295" y="177" fill="#d1d5db" font-size="10" text-anchor="middle">interpreter.js</text>
        <text x="25" y="215" fill="#9ca3af" font-size="10">• In-thread pure JS AST traversal</text>
        <text x="25" y="232" fill="#9ca3af" font-size="10">• Instant execution for 95% syllabus</text>
        <text x="25" y="249" fill="#9ca3af" font-size="10">• Emits standard Snapshot contract</text>

        <!-- Engine 2 Box -->
        <rect x="380" y="125" width="370" height="135" rx="8" fill="#1a2233" stroke="#3b82f6" stroke-width="1.5"/>
        <text x="395" y="145" fill="#60a5fa" font-size="11" font-weight="700">ENGINE 2: REAL CPYTHON 3.14 (WEB WORKER)</text>
        <rect x="395" y="158" width="160" height="30" rx="4" fill="#282c34" stroke="#3b82f6"/>
        <text x="475" y="177" fill="#93c5fd" font-size="10" text-anchor="middle">Pyodide 314.0.7 WASM</text>
        <rect x="570" y="158" width="165" height="30" rx="4" fill="#282c34" stroke="#10b981"/>
        <text x="652" y="177" fill="#6ee7b7" font-size="10" text-anchor="middle">tracer.py (AstAnalyzer)</text>
        <text x="395" y="215" fill="#9ca3af" font-size="10">• Isolated worker thread (zero UI lag)</text>
        <text x="395" y="232" fill="#9ca3af" font-size="10">• Full standard library, OOP, try/except</text>
        <text x="395" y="249" fill="#9ca3af" font-size="10">• Hybrid streaming & 3.0s hard watchdog</text>

        <defs>
          <marker id="arrow-amber" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#f59e0b"/>
          </marker>
          <marker id="arrow-blue" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#3b82f6"/>
          </marker>
        </defs>
      </svg>
    </div>`;
  } else if (mermaidText.includes('Watchdog') || mermaidText.includes('Tier 1')) {
    // Two-Tier Watchdog Diagram SVG
    return `
    <div class="diagram-box">
      <div class="diagram-title">Figure 5.1: Two-Tier Watchdog Defense System</div>
      <svg viewBox="0 0 760 170" class="diagram-svg">
        <rect x="10" y="10" width="140" height="50" rx="6" fill="#1e2227" stroke="#4b5563"/>
        <text x="80" y="32" fill="#f3f4f6" font-size="11" text-anchor="middle" font-weight="600">Student Code</text>
        <text x="80" y="47" fill="#9ca3af" font-size="9" text-anchor="middle">Execution Starts</text>

        <path d="M 150 35 L 200 35" stroke="#9ca3af" stroke-width="2"/>

        <rect x="200" y="10" width="180" height="50" rx="6" fill="#1e293b" stroke="#f59e0b" stroke-width="1.5"/>
        <text x="290" y="30" fill="#fbbf24" font-size="11" text-anchor="middle" font-weight="700">TIER 1: In-Tracer Cap</text>
        <text x="290" y="46" fill="#d1d5db" font-size="9.5" text-anchor="middle">Step limit = 2,000 steps (~130ms)</text>

        <path d="M 380 35 L 430 35" stroke="#9ca3af" stroke-width="2"/>

        <rect x="430" y="10" width="150" height="50" rx="6" fill="#1c2d27" stroke="#10b981" stroke-width="1.5"/>
        <text x="505" y="30" fill="#34d399" font-size="11" text-anchor="middle" font-weight="700">Normal Exit</text>
        <text x="505" y="46" fill="#9ca3af" font-size="9.5" text-anchor="middle">Callback: DONE</text>

        <!-- Fall through to Tier 2 -->
        <path d="M 290 60 L 290 100 L 330 100" stroke="#ef4444" stroke-width="1.5"/>
        <text x="210" y="85" fill="#f87171" font-size="9">Bare except or C hang</text>

        <rect x="330" y="75" width="220" height="50" rx="6" fill="#3b1d1d" stroke="#ef4444" stroke-width="1.5"/>
        <text x="440" y="95" fill="#fca5a5" font-size="11" text-anchor="middle" font-weight="700">TIER 2: Main-Thread Watchdog</text>
        <text x="440" y="112" fill="#e5e7eb" font-size="9.5" text-anchor="middle">Hard 3.0s kill via worker.terminate()</text>

        <path d="M 550 100 L 600 100" stroke="#ef4444" stroke-width="2"/>

        <rect x="600" y="75" width="150" height="50" rx="6" fill="#1e2227" stroke="#f59e0b" stroke-width="1.5"/>
        <text x="675" y="95" fill="#fbbf24" font-size="10.5" text-anchor="middle" font-weight="700">Partial Preservation</text>
        <text x="675" y="112" fill="#d1d5db" font-size="9" text-anchor="middle">Step N [⏱️ Interrupted]</text>
      </svg>
    </div>`;
  }
  return `<pre class="code-block" data-lang="diagram"><code>${escapeHtml(mermaidText)}</code></pre>`;
}

// Generate the complete HTML document with publication styling
function generateHtmlDocument(contentHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>DevArena Studio — Real Python Compiler Technical Architecture</title>
  <style>
    @page {
      size: A4;
      margin: 16mm 14mm 16mm 14mm;
    }

    @page :left {
      @bottom-left {
        content: "DevArena Studio — Technical Architecture Specification";
        font-size: 8pt;
        color: #718096;
      }
      @bottom-right {
        content: counter(page);
        font-size: 8pt;
        font-weight: bold;
        color: #2d3748;
      }
    }

    @page :right {
      @bottom-right {
        content: "DevArena Studio — Technical Architecture Specification";
        font-size: 8pt;
        color: #718096;
      }
      @bottom-left {
        content: counter(page);
        font-size: 8pt;
        font-weight: bold;
        color: #2d3748;
      }
    }

    * {
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 9.8pt;
      line-height: 1.55;
      color: #1f2937;
      background: #ffffff;
      margin: 0;
      padding: 0;
    }

    /* Cover / Header Section */
    .cover-card {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
      color: #ffffff;
      border-radius: 8px;
      padding: 24px 28px;
      margin-bottom: 24px;
      border: 1px solid #334155;
      page-break-after: avoid;
    }

    .cover-badge-row {
      display: flex;
      gap: 8px;
      margin-bottom: 12px;
      flex-wrap: wrap;
    }

    .cover-badge {
      font-size: 7.5pt;
      font-weight: 700;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      padding: 3px 8px;
      border-radius: 4px;
    }

    .badge-amber { background: #b45309; color: #fef3c7; }
    .badge-blue { background: #1d4ed8; color: #dbeafe; }
    .badge-green { background: #047857; color: #d1fae5; }
    .badge-gray { background: #374151; color: #e5e7eb; }

    .cover-title {
      font-size: 19pt;
      font-weight: 800;
      line-height: 1.25;
      margin: 0 0 8px 0;
      color: #ffffff;
    }

    .cover-subtitle {
      font-size: 10.5pt;
      color: #94a3b8;
      margin: 0 0 16px 0;
    }

    .cover-meta-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      padding-top: 14px;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
      font-size: 8pt;
    }

    .meta-item strong {
      display: block;
      color: #94a3b8;
      font-weight: 600;
      margin-bottom: 2px;
    }

    .meta-item span {
      color: #f1f5f9;
      font-weight: 700;
    }

    /* Headings */
    h1.doc-title {
      display: none; /* In cover */
    }

    h2.doc-h2 {
      font-size: 13pt;
      font-weight: 800;
      color: #0f172a;
      margin: 22px 0 10px 0;
      padding-bottom: 5px;
      border-bottom: 2px solid #e2e8f0;
      page-break-after: avoid;
    }

    h3.doc-h3 {
      font-size: 10.8pt;
      font-weight: 700;
      color: #1e293b;
      margin: 16px 0 6px 0;
      page-break-after: avoid;
    }

    h4.doc-h4 {
      font-size: 9.8pt;
      font-weight: 700;
      color: #334155;
      margin: 12px 0 4px 0;
      page-break-after: avoid;
    }

    p.doc-p {
      margin: 0 0 9px 0;
      text-align: justify;
    }

    blockquote.doc-quote {
      margin: 10px 0;
      padding: 8px 14px;
      background: #f8fafc;
      border-left: 3.5px solid #3b82f6;
      color: #334155;
      font-size: 9pt;
      border-radius: 0 4px 4px 0;
      page-break-inside: avoid;
    }

    hr.doc-divider {
      border: 0;
      height: 1px;
      background: #e2e8f0;
      margin: 18px 0;
    }

    /* Tables */
    .table-wrap {
      margin: 12px 0;
      width: 100%;
      page-break-inside: avoid;
    }

    table.doc-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.4pt;
      line-height: 1.4;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      overflow: hidden;
    }

    table.doc-table th {
      background: #1e293b;
      color: #f8fafc;
      font-weight: 700;
      text-align: left;
      padding: 6px 10px;
      border: 1px solid #334155;
    }

    table.doc-table td {
      padding: 5px 10px;
      border: 1px solid #e2e8f0;
      color: #1e293b;
    }

    table.doc-table tr:nth-child(even) td {
      background: #f8fafc;
    }

    /* Code Blocks */
    pre.code-block {
      background: #0f172a;
      color: #f8fafc;
      font-family: "JetBrains Mono", Consolas, Menlo, Monaco, monospace;
      font-size: 8pt;
      line-height: 1.45;
      padding: 12px 14px;
      border-radius: 6px;
      margin: 10px 0;
      border: 1px solid #1e293b;
      overflow-x: auto;
      white-space: pre;
      page-break-inside: avoid;
    }

    code.inline-code {
      font-family: "JetBrains Mono", Consolas, Menlo, Monaco, monospace;
      font-size: 8.5pt;
      background: #f1f5f9;
      color: #0f172a;
      padding: 1px 4px;
      border-radius: 3px;
      border: 1px solid #e2e8f0;
    }

    /* Syntax Tokens */
    .tok-keyword { color: #f43f5e; font-weight: 700; }
    .tok-type { color: #38bdf8; font-weight: 600; }
    .tok-string { color: #34d399; }
    .tok-comment { color: #64748b; font-style: italic; }

    /* Diagrams */
    .diagram-box {
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 6px;
      padding: 12px;
      margin: 12px 0;
      page-break-inside: avoid;
    }

    .diagram-title {
      font-size: 8.5pt;
      font-weight: 700;
      color: #94a3b8;
      text-align: center;
      margin-bottom: 8px;
      letter-spacing: 0.5px;
    }

    .diagram-svg {
      width: 100%;
      height: auto;
      display: block;
    }

    /* Lists */
    ul.doc-list, ol.doc-olist {
      margin: 6px 0 10px 0;
      padding-left: 20px;
    }

    ul.doc-list li, ol.doc-olist li {
      margin-bottom: 4px;
    }

    a.doc-link {
      color: #2563eb;
      text-decoration: none;
    }

    .doc-math {
      font-family: "Cambria Math", "Times New Roman", serif;
      font-style: italic;
    }
  </style>
</head>
<body>

  <!-- Cover Header Card -->
  <div class="cover-card">
    <div class="cover-badge-row">
      <span class="cover-badge badge-amber">DevArena Studio</span>
      <span class="cover-badge badge-blue">CPython 3.14.0 Runtime</span>
      <span class="cover-badge badge-green">Pyodide 314.0.7 WASM</span>
      <span class="cover-badge badge-gray">CBSE Curriculum 083 / 065</span>
    </div>
    <div class="cover-title">Real Python Compiler & Tracing Subsystem<br>Technical Architecture Specification</div>
    <div class="cover-subtitle">Dual-Engine Visualizer, Per-Frame Pending Reconciliation, WebAssembly Worker Pipeline, Dual Watchdogs & Parity Audits</div>
    <div class="cover-meta-grid">
      <div class="meta-item">
        <strong>ARCHITECTURE:</strong>
        <span>Dual-Engine (AST + WASM)</span>
      </div>
      <div class="meta-item">
        <strong>STATUS:</strong>
        <span>VERIFIED & COMMITTED</span>
      </div>
      <div class="meta-item">
        <strong>BRANCH:</strong>
        <span>feature/real-cpython-engine</span>
      </div>
      <div class="meta-item">
        <strong>ORACLE INVARIANTS:</strong>
        <span>37 / 37 PASSED (100%)</span>
      </div>
    </div>
  </div>

  <!-- Document Content -->
  ${contentHtml}

</body>
</html>`;
}

async function run() {
  console.log('================================================================');
  console.log(' DEVARENA STUDIO - TECHNICAL ARCHITECTURE PDF GENERATOR         ');
  console.log('================================================================\n');

  if (!fs.existsSync(MD_PATH)) {
    throw new Error(`Markdown file not found: ${MD_PATH}`);
  }

  console.log('[1/4] Reading Markdown specification:');
  console.log(`      Path: ${MD_PATH}`);
  const mdContent = fs.readFileSync(MD_PATH, 'utf-8');

  console.log('[2/4] Parsing Markdown into Publication HTML with Vector SVG Diagrams...');
  const bodyHtml = markdownToHtml(mdContent);
  const fullHtml = generateHtmlDocument(bodyHtml);
  fs.writeFileSync(HTML_PATH, fullHtml, 'utf-8');
  console.log(`      ✓ Rendered HTML saved: ${HTML_PATH} (${fs.statSync(HTML_PATH).size} bytes)`);

  console.log('[3/4] Launching Headless Chromium via CDP for Print-to-PDF rendering...');
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(fullHtml);
  });
  await new Promise(r => server.listen(8140, r));

  const chromeProc = spawn('/usr/bin/chromium', [
    '--headless=new',
    '--remote-debugging-port=9230',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1280,1024'
  ]);

  let wsUrl = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 200));
    try {
      const res = await fetch('http://127.0.0.1:9230/json/new?about:blank', { method: 'PUT' });
      if (res.ok) {
        const info = await res.json();
        wsUrl = info.webSocketDebuggerUrl;
        break;
      }
    } catch (e) {}
  }

  if (!wsUrl) throw new Error('Could not connect to Headless Chromium CDP.');

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  let msgId = 0;
  const callbacks = new Map();
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.id && callbacks.has(data.id)) {
      const { resolve, reject } = callbacks.get(data.id);
      callbacks.delete(data.id);
      if (data.error) reject(new Error(JSON.stringify(data.error)));
      else resolve(data.result);
    }
  };

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++msgId;
      callbacks.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  try {
    await send('Page.enable');
    await send('Page.navigate', { url: 'http://localhost:8140/' });
    await new Promise(r => setTimeout(r, 1500));

    console.log('[4/4] Generating Vector A4 PDF via Page.printToPDF...');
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
          <span>DevArena Studio — Engineering Specification</span>
          <span>Real Python Compiler Architecture (CPython 3.14)</span>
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
    console.log(`      ✓ PDF saved to docs: ${PDF_PATH} (${(pdfBuffer.length / 1024).toFixed(1)} KB)`);

    if (fs.existsSync(ARTIFACT_DIR)) {
      const artifactPdfPath = path.join(ARTIFACT_DIR, 'REAL_PYTHON_COMPILER_TECHNICAL_ARCHITECTURE.pdf');
      fs.writeFileSync(artifactPdfPath, pdfBuffer);
      console.log(`      ✓ PDF copied to artifact directory: ${artifactPdfPath}`);
    }

    console.log('\n============================================================');
    console.log(' TECHNICAL ARCHITECTURE PDF SUCCESSFULLY GENERATED!         ');
    console.log('============================================================\n');

  } finally {
    try { ws.close(); } catch (e) {}
    try { chromeProc.kill(); } catch (e) {}
    try { server.close(); } catch (e) {}
  }
}

run().catch(err => {
  console.error('\n❌ PDF Generation Failed:', err);
  process.exit(1);
});
