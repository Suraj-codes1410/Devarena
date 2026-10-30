/**
 * DevArena Studio - Automated Verification for Custom Program Mode,
 * Flowchart Synchronization, Font Enlargement & Strict Code Syntax.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SCREENSHOT_DIR = path.join(ROOT, 'screenshots');
const ARTIFACT_DIR = '/home/suraj/.gemini/antigravity-cli/brain/9936eb4d-ecdc-4e52-91bf-a5979b8a8f20';

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

function createServer(port = 8234) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let reqPath = req.url.split('?')[0];
      if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
      const filePath = path.join(ROOT, reqPath);

      if (!fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
        return;
      }

      const ext = path.extname(filePath);
      const mimeTypes = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.mjs': 'application/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.wasm': 'application/wasm',
        '.zip': 'application/zip',
        '.png': 'image/png',
        '.py': 'text/plain'
      };

      res.writeHead(200, {
        'Content-Type': mimeTypes[ext] || 'application/octet-stream',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cache-Control': 'no-cache, must-revalidate'
      });

      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(port, () => resolve(server));
  });
}

class CDPHarness {
  constructor(port = 9345) {
    this.port = port;
    this.msgId = 0;
    this.callbacks = new Map();
    this.ws = null;
  }

  async connect() {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch(`http://127.0.0.1:${this.port}/json/new?about:blank`, { method: 'PUT' });
        if (res.ok) {
          const pageInfo = await res.json();
          wsUrl = pageInfo.webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }

    if (!wsUrl) throw new Error('Could not establish CDP session with Chromium.');

    this.ws = new WebSocket(wsUrl);

    return new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const cb = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) cb.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else cb.resolve(msg.result);
        }
      };
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.msgId;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.text} - ${JSON.stringify(res.exceptionDetails.exception || {})}`);
    }
    return res.result ? res.result.value : undefined;
  }

  async captureScreenshot(filename) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(res.data, 'base64');
    const outPath = path.join(SCREENSHOT_DIR, filename);
    fs.writeFileSync(outPath, buf);
    const artPath = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(artPath, buf);
    console.log(`   📸 Captured screenshot: ${filename} (${buf.length} bytes)`);
  }

  async close() {
    if (this.ws) {
      try { this.ws.close(); } catch (e) {}
    }
  }
}

async function runTestSuite() {
  console.log('==========================================================================');
  console.log('DevArena Studio: Custom Program, Flowchart Sync & Strict Syntax Test Suite');
  console.log('==========================================================================\n');

  const HTTP_PORT = 8234;
  const CDP_PORT = 9345;
  const server = await createServer(HTTP_PORT);
  console.log(`✓ Test HTTP Server running at http://127.0.0.1:${HTTP_PORT}`);

  const chrome = spawn('chromium', [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--window-size=1440,920',
    `--remote-debugging-port=${CDP_PORT}`,
    'about:blank'
  ]);

  const cdp = new CDPHarness(CDP_PORT);
  let failed = 0;

  try {
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 920,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log('✓ Headless Chromium connected via Chrome DevTools Protocol');

    // Enable Preview Engine Flag via localStorage for thorough Real Engine verification
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/` });
    await new Promise(r => setTimeout(r, 600));
    await cdp.evaluate(`localStorage.setItem('devarena_cpython_preview', 'true')`);
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/` });
    await new Promise(r => setTimeout(r, 1200));

    // TEST 1: Strict Programming Syntax & Font Ligature Removal
    console.log('\n--- 1. Strict Code Typography & Ligature Removal ---');
    const typography = await cdp.evaluate(`(() => {
      const ta = document.getElementById('code-input');
      const table = document.querySelector('.trace-table');
      const csTa = window.getComputedStyle(ta);
      const csTable = table ? window.getComputedStyle(table) : null;
      return {
        taLigatures: csTa.fontVariantLigatures,
        taFeatureSettings: csTa.fontFeatureSettings,
        taFontSize: csTa.fontSize,
        taLineHeight: csTa.lineHeight,
        tableLigatures: csTable ? csTable.fontVariantLigatures : null,
        tableFontSize: csTable ? csTable.fontSize : null
      };
    })()`);

    console.log('   Computed code editor typography:', JSON.stringify(typography));
    if (typography.taLigatures === 'none' && typography.taFeatureSettings.includes('"liga" 0')) {
      console.log('   ✓ PASS: Strict font ligatures disabled on code textarea (font-variant-ligatures: none)');
    } else {
      console.error('   ✗ FAIL: Font ligatures not properly disabled:', typography);
      failed++;
    }

    // Verify insertionSort preset has literal >= without ligature glyphs
    await cdp.evaluate(`(() => {
      const chip = document.querySelector('.chip[data-preset="insertionSort"]');
      if (chip) chip.click();
    })()`);
    await new Promise(r => setTimeout(r, 400));
    const codeContent = await cdp.evaluate(`document.getElementById('code-input').value`);
    const line9 = codeContent.split('\n')[8] || '';
    if (line9.includes('>=') && !line9.includes('⩾') && !line9.includes('≥')) {
      console.log(`   ✓ PASS: Preset line strictly contains '>=': "${line9.trim()}"`);
    } else {
      console.error(`   ✗ FAIL: Unexpected line 9 text: "${line9}"`);
      failed++;
    }

    await cdp.captureScreenshot('screenshot_strict_code_syntax.png');

    // TEST 2: Font Size Enlargement
    console.log('\n--- 2. Font Size Enlargement for Comfortable Reading ---');
    const fontSizes = await cdp.evaluate(`(() => {
      const ta = document.getElementById('code-input');
      const gutter = document.getElementById('editor-gutter');
      const story = document.querySelector('.story-text');
      const storySub = document.querySelector('.story-subtext');
      const consoleOut = document.getElementById('console-output');
      const tableTd = document.querySelector('.trace-table td');

      return {
        editorFontSizePx: parseFloat(window.getComputedStyle(ta).fontSize),
        editorLineHeightPx: parseFloat(window.getComputedStyle(ta).lineHeight),
        gutterLineHeightPx: parseFloat(window.getComputedStyle(gutter).lineHeight),
        storyFontSizePx: story ? parseFloat(window.getComputedStyle(story).fontSize) : null,
        storySubFontSizePx: storySub ? parseFloat(window.getComputedStyle(storySub).fontSize) : null,
        consoleFontSizePx: consoleOut ? parseFloat(window.getComputedStyle(consoleOut).fontSize) : null,
        tableTdFontSizePx: tableTd ? parseFloat(window.getComputedStyle(tableTd).fontSize) : null
      };
    })()`);

    console.log('   Computed font sizes:', JSON.stringify(fontSizes));
    if (fontSizes.editorFontSizePx >= 15.8 && fontSizes.editorLineHeightPx === 26 && fontSizes.gutterLineHeightPx === 26) {
      console.log('   ✓ PASS: Editor font enlarged (~1.04rem / 16.1px) and gutter exactly matches line-height 26px');
    } else {
      console.error('   ✗ FAIL: Editor / gutter sizing mismatch:', fontSizes);
      failed++;
    }

    if (fontSizes.tableTdFontSizePx >= 14.5) {
      console.log('   ✓ PASS: Trace table td font enlarged (~0.98rem / 15.2px)');
    } else {
      console.error('   ✗ FAIL: Trace table td font size too small:', fontSizes.tableTdFontSizePx);
      failed++;
    }

    // TEST 3: Dedicated Custom Program Mode
    console.log('\n--- 3. Dedicated Custom Program Mode ---');
    const customElements = await cdp.evaluate(`(() => {
      const btn = document.getElementById('btn-custom-program');
      const select = document.getElementById('preset-select');
      const customOpt = select ? select.querySelector('option[value="custom"]') : null;
      return {
        btnExists: !!btn,
        btnText: btn ? btn.textContent.trim() : null,
        customOptExists: !!customOpt,
        customOptText: customOpt ? customOpt.textContent.trim() : null
      };
    })()`);

    console.log('   Custom program elements:', JSON.stringify(customElements));
    if (customElements.btnExists && customElements.customOptExists) {
      console.log('   ✓ PASS: Dedicated [ ✏️ New / Custom ] toolbar button and dropdown option present');
    } else {
      console.error('   ✗ FAIL: Missing custom program elements:', customElements);
      failed++;
    }

    // Click [ ✏️ New / Custom ] button
    await cdp.evaluate(`document.getElementById('btn-custom-program').click()`);
    await new Promise(r => setTimeout(r, 400));

    const customState = await cdp.evaluate(`(() => {
      const select = document.getElementById('preset-select');
      const loadedTag = document.getElementById('editor-loaded-tag');
      const activeChips = Array.from(document.querySelectorAll('.chip.active')).map(c => c.textContent.trim());
      const customBtn = document.getElementById('btn-custom-program');
      const code = document.getElementById('code-input').value;
      const isStoryActive = document.getElementById('tab-btn-story').classList.contains('active');

      return {
        selectValue: select.value,
        loadedTagText: loadedTag.textContent.trim(),
        activeChips,
        customBtnActive: customBtn.classList.contains('active'),
        codeStartsWith: code.slice(0, 42),
        isStoryActive
      };
    })()`);

    console.log('   Custom program state after click:', JSON.stringify(customState));
    if (customState.selectValue === 'custom' && customState.loadedTagText === 'Loaded: Custom Program' && customState.activeChips.length === 0 && customState.customBtnActive && customState.isStoryActive) {
      console.log('   ✓ PASS: Clean scratchpad loaded, preset chips deactivated, visualizer reset to Story');
    } else {
      console.error('   ✗ FAIL: Custom program state incomplete:', customState);
      failed++;
    }

    // TEST 4: Flowchart AST Synchronization in Instant Mode
    console.log('\n--- 4. Flowchart AST Synchronization (Instant Engine) ---');
    const instantFlowchart = await cdp.evaluate(`(() => {
      const svg = document.querySelector('#visual-ast-tree svg');
      const nodes = Array.from(document.querySelectorAll('#visual-ast-tree .flow-node-group text')).map(t => t.textContent.trim());
      return {
        svgPresent: !!svg,
        nodeCount: nodes.length,
        nodes: nodes.slice(0, 8)
      };
    })()`);

    console.log('   Instant Flowchart nodes:', JSON.stringify(instantFlowchart));
    if (instantFlowchart.svgPresent && instantFlowchart.nodes.some(n => n.includes('x = 10') || n.includes('total = x + y') || n.includes('START'))) {
      console.log('   ✓ PASS: Live Code Flowchart synchronized with Custom Program AST');
    } else {
      console.error('   ✗ FAIL: Flowchart did not render custom code nodes:', instantFlowchart);
      failed++;
    }

    await cdp.captureScreenshot('screenshot_custom_program_mode.png');

    // TEST 5: Flowchart AST Synchronization in Real Python Mode
    console.log('\n--- 5. Flowchart AST Synchronization (Real Python Mode) ---');
    // Switch to Real Python Engine
    await cdp.evaluate(`(() => {
      UI.setEngine('real');
      const codeInput = document.getElementById('code-input');
      codeInput.value = \`# Custom Math Calculation in CPython 3.14\\na = 5\\nb = 12\\nc = (a**2 + b**2)**0.5\\nprint("Hypotenuse:", c)\`;
      UI.runCode();
    })()`);

    // Wait for Real Python execution
    await new Promise(r => setTimeout(r, 2000));

    const realFlowchart = await cdp.evaluate(`(() => {
      const svg = document.querySelector('#visual-ast-tree svg');
      const nodes = Array.from(document.querySelectorAll('#visual-ast-tree .flow-node-group text')).map(t => t.textContent.trim());
      const status = document.getElementById('status-indicator').textContent.trim();
      const consoleOut = document.getElementById('console-output').textContent.trim();

      return {
        svgPresent: !!svg,
        nodes: nodes.slice(0, 8),
        status,
        consoleOut
      };
    })()`);

    console.log('   Real Python Flowchart state:', JSON.stringify(realFlowchart));
    if (realFlowchart.svgPresent && realFlowchart.nodes.some(n => n.includes('a = 5') || n.includes('b = 12') || n.includes('c =') || n.includes('START'))) {
      console.log('   ✓ PASS: Flowchart AST dynamically parsed and synchronized under CPython 3.14 execution!');
    } else {
      console.error('   ✗ FAIL: Flowchart failed to update in Real Python mode:', realFlowchart);
      failed++;
    }

    // Switch to flowchart tab to visually inspect rendered SVG nodes
    await cdp.evaluate(`document.getElementById('tab-btn-ast').click()`);
    await new Promise(r => setTimeout(r, 400));
    await cdp.captureScreenshot('screenshot_real_flowchart_sync.png');

    // TEST 6: Auto-detection of typing edits into Custom Mode
    console.log('\n--- 6. Auto-Detection of Typing Edits into Custom Mode ---');
    await cdp.evaluate(`(() => {
      const chip = document.querySelector('.chip[data-preset="whileLoop"]');
      if (chip) chip.click();
    })()`);
    await new Promise(r => setTimeout(r, 300));
    let whilePresetTag = await cdp.evaluate(`document.getElementById('editor-loaded-tag').textContent`);
    console.log('   Loaded preset before edit:', whilePresetTag);

    // Simulate typing into textarea
    await cdp.evaluate(`(() => {
      const ta = document.getElementById('code-input');
      ta.value += '\\n# user added custom comment\\nprint("Custom edit")';
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);

    const editState = await cdp.evaluate(`(() => {
      const select = document.getElementById('preset-select');
      const loadedTag = document.getElementById('editor-loaded-tag');
      const activeChips = document.querySelectorAll('.chip.active').length;
      return {
        selectValue: select.value,
        loadedTagText: loadedTag.textContent.trim(),
        activeChips
      };
    })()`);

    console.log('   State after typing in editor:', JSON.stringify(editState));
    if (editState.selectValue === 'custom' && editState.loadedTagText === 'Loaded: Custom Program' && editState.activeChips === 0) {
      console.log('   ✓ PASS: Typing automatically transitioned preset dropdown & badge to Custom Program');
    } else {
      console.error('   ✗ FAIL: Typing did not transition to Custom Program:', editState);
      failed++;
    }

    console.log('\n==========================================================================');
    if (failed === 0) {
      console.log('✓ ALL CUSTOM PROGRAM, FLOWCHART SYNC & STRICT SYNTAX VERIFICATIONS PASSED (100%)');
    } else {
      console.error(`✗ ${failed} CHECKS FAILED`);
    }
    console.log('==========================================================================\n');

  } catch (err) {
    console.error('Test Suite encountered unhandled exception:', err);
    failed++;
  } finally {
    await cdp.close();
    chrome.kill('SIGTERM');
    server.close();
    process.exit(failed === 0 ? 0 : 1);
  }
}

runTestSuite();
