/**
 * DevArena Studio - User Guide Handbook PDF Generator
 * scripts/generate_handbook_pdf.js
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const GUIDES_DIR = path.join(ROOT, 'docs', 'guides');
const MD_PATH = path.join(GUIDES_DIR, 'USER_GUIDE_HANDBOOK.md');
const HTML_PATH = path.join(GUIDES_DIR, 'USER_GUIDE_HANDBOOK.html');
const PDF_PATH = path.join(GUIDES_DIR, 'USER_GUIDE_HANDBOOK.pdf');
const ARTIFACT_DIR = '/home/suraj/.gemini/antigravity-cli/brain/9936eb4d-ecdc-4e52-91bf-a5979b8a8f20';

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

function highlightCode(code, lang) {
  let esc = escapeHtml(code);
  if (lang === 'python' || lang === 'py') {
    esc = esc
      .replace(/(#.*$)/gm, '<span class="tok-comment">$1</span>')
      .replace(/\b(def|class|return|if|elif|else|while|for|in|try|except|finally|raise|import|from|as|with|pass|break|continue|True|False|None|self)\b/g, '<span class="tok-keyword">$1</span>')
      .replace(/\b(int|float|str|bool|list|dict|tuple|set|range|print|len|append|pop)\b/g, '<span class="tok-type">$1</span>')
      .replace(/('[^']*'|"[^"]*")/g, '<span class="tok-string">$1</span>');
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
        const codeText = codeBuffer.join('\n');
        html.push(`<pre class="code-block" data-lang="${codeLang}"><code>${highlightCode(codeText, codeLang)}</code></pre>`);
        inCodeBlock = false;
        codeBuffer = [];
        codeLang = '';
      } else {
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

function generateHtmlDocument(contentHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>DevArena Studio — User Guide Handbook</title>
  <style>
    @page {
      size: A4;
      margin: 16mm 14mm 16mm 14mm;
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

    .badge {
      display: inline-block;
      font-size: 7.5pt;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      padding: 3px 8px;
      border-radius: 4px;
    }

    .badge-primary   { background: #3b82f6; color: #ffffff; }
    .badge-success   { background: #10b981; color: #ffffff; }
    .badge-amber     { background: #f59e0b; color: #111827; }
    .badge-purple    { background: #8b5cf6; color: #ffffff; }

    .cover-title {
      font-size: 21pt;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin: 0 0 8px 0;
      color: #f8fafc;
      line-height: 1.25;
    }

    .cover-subtitle {
      font-size: 10.5pt;
      color: #94a3b8;
      margin: 0 0 16px 0;
      line-height: 1.45;
    }

    .cover-meta {
      display: flex;
      gap: 20px;
      font-size: 8pt;
      color: #cbd5e1;
      border-top: 1px solid #334155;
      padding-top: 12px;
      flex-wrap: wrap;
    }

    .cover-meta span strong {
      color: #38bdf8;
    }

    .doc-h2 {
      font-size: 13.5pt;
      font-weight: 700;
      color: #0f172a;
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 6px;
      margin-top: 26px;
      margin-bottom: 12px;
      page-break-after: avoid;
      page-break-inside: avoid;
    }

    .doc-h3 {
      font-size: 11pt;
      font-weight: 700;
      color: #1e293b;
      margin-top: 18px;
      margin-bottom: 6px;
      page-break-after: avoid;
    }

    .doc-p {
      margin: 0 0 10px 0;
      text-align: justify;
    }

    .doc-quote {
      border-left: 3.5px solid #3b82f6;
      background: #f8fafc;
      margin: 12px 0;
      padding: 8px 14px;
      font-size: 9.2pt;
      color: #475569;
      font-style: italic;
      border-radius: 0 4px 4px 0;
    }

    .doc-divider {
      border: 0;
      border-top: 1px solid #e2e8f0;
      margin: 20px 0;
    }

    .doc-list, .doc-olist {
      margin: 0 0 12px 0;
      padding-left: 22px;
    }

    .doc-list li, .doc-olist li {
      margin-bottom: 4px;
      line-height: 1.5;
    }

    .inline-code {
      font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      font-size: 8.5pt;
      background: #f1f5f9;
      color: #0369a1;
      padding: 1.5px 5px;
      border-radius: 3px;
      border: 1px solid #e2e8f0;
    }

    .code-block {
      background: #1e2227;
      color: #abb2bf;
      border-radius: 6px;
      padding: 12px 14px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 8.2pt;
      line-height: 1.45;
      overflow-x: auto;
      margin: 12px 0;
      border: 1px solid #333842;
      page-break-inside: avoid;
    }

    .tok-keyword { color: #e06c75; font-weight: 600; }
    .tok-type    { color: #e5c07b; }
    .tok-string  { color: #98c379; }
    .tok-comment { color: #5c6370; font-style: italic; }

    .table-wrap {
      margin: 14px 0;
      page-break-inside: avoid;
    }

    .doc-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.5pt;
      text-align: left;
    }

    .doc-table th {
      background: #0f172a;
      color: #f8fafc;
      font-weight: 600;
      padding: 7px 10px;
      border: 1px solid #334155;
    }

    .doc-table td {
      padding: 7px 10px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
      line-height: 1.4;
    }

    .doc-table tr:nth-child(even) td {
      background: #f8fafc;
    }
  </style>
</head>
<body>
  <div class="cover-card">
    <div class="cover-badge-row">
      <span class="badge badge-primary">Official Handbook</span>
      <span class="badge badge-success">Track A: Educators</span>
      <span class="badge badge-amber">Track B: Students</span>
      <span class="badge badge-purple">Track C: Interview Prep</span>
    </div>
    <h1 class="cover-title">DevArena Studio: User Guide &amp; Handbook</h1>
    <div class="cover-subtitle">A Complete Operational Guide Tailored for Teachers, Students &amp; Coding Interview Candidates</div>
    <div class="cover-meta">
      <span><strong>Document:</strong> GUIDE-MANUAL-2026</span>
      <span><strong>Curricula:</strong> CBSE CS (083) &amp; IP (065)</span>
      <span><strong>DSA Topics:</strong> Arrays, Stacks, Queues, Graphs, Trees</span>
      <span><strong>Target:</strong> Classroom, Homework &amp; Tech Interviews</span>
    </div>
  </div>

  ${contentHtml}
</body>
</html>`;
}

async function main() {
  console.log('1. Reading Handbook Markdown:', MD_PATH);
  const md = fs.readFileSync(MD_PATH, 'utf8');

  console.log('2. Converting to HTML...');
  const htmlBody = markdownToHtml(md);
  const fullHtml = generateHtmlDocument(htmlBody);
  fs.writeFileSync(HTML_PATH, fullHtml, 'utf8');
  console.log(`   ✓ HTML generated at: ${HTML_PATH}`);

  console.log('3. Starting temporary HTTP Server for Chromium...');
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fullHtml);
  });

  const PORT = 8359;
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  console.log(`   ✓ Serving on http://127.0.0.1:${PORT}`);

  console.log('4. Launching Headless Chromium to generate PDF...');
  const CDP_PORT = 9489;
  const chrome = spawn('chromium', [
    `--remote-debugging-port=${CDP_PORT}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage'
  ], { stdio: 'ignore' });

  // Connect CDP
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
    await new Promise(r => setTimeout(r, 1500));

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
          <span>DevArena Studio — User Guide Handbook</span>
          <span>Educators • Students • Technical Interview Candidates</span>
        </div>
      `,
      footerTemplate: `
        <div style="font-family: -apple-system, sans-serif; font-size: 7.5pt; color: #94a3b8; width: 100%; display: flex; justify-content: space-between; padding: 0 25px;">
          <span>Target: CBSE CS (083) / IP (065) &amp; DSA</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>
      `,
      preferCSSPageSize: false
    });

    const pdfBuffer = Buffer.from(pdfRes.data, 'base64');
    fs.writeFileSync(PDF_PATH, pdfBuffer);
    console.log(`   ✓ PDF saved to: ${PDF_PATH} (${(pdfBuffer.length / 1024).toFixed(1)} KB)`);

    if (fs.existsSync(ARTIFACT_DIR)) {
      const artifactPdfPath = path.join(ARTIFACT_DIR, 'DEVARENA_STUDIO_USER_GUIDE_HANDBOOK.pdf');
      fs.writeFileSync(artifactPdfPath, pdfBuffer);
      console.log(`   ✓ PDF copied to artifact directory: ${artifactPdfPath}`);
    }

    console.log('\n========================================================');
    console.log(' SUCCESS: User Guide Handbook & PDF Generated!');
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
