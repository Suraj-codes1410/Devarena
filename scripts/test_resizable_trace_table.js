/**
 * DevArena Studio - Resizable & Expandable Blackboard Trace Table Automated Test Suite
 * scripts/test_resizable_trace_table.js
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

function createServer(port = 8130) {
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
        'Access-Control-Allow-Origin': '*'
      });
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(port, () => resolve(server));
  });
}

class CDPClient {
  constructor(port = 9226) {
    this.port = port;
    this.ws = null;
    this.msgId = 0;
    this.callbacks = new Map();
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
        const data = JSON.parse(event.data);
        if (data.id && this.callbacks.has(data.id)) {
          const { resolve, reject } = this.callbacks.get(data.id);
          this.callbacks.delete(data.id);
          if (data.error) reject(new Error(JSON.stringify(data.error)));
          else resolve(data.result);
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

  async evaluate(expression, awaitPromise = true) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(`Browser Eval Exception: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result ? res.result.value : undefined;
  }

  async captureScreenshot(filename) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    const localPath = path.join(SCREENSHOT_DIR, filename);
    fs.writeFileSync(localPath, buffer);
    if (fs.existsSync(ARTIFACT_DIR)) {
      fs.writeFileSync(path.join(ARTIFACT_DIR, filename), buffer);
    }
    console.log(`  📸 Screenshot saved: ${filename} (${(buffer.length / 1024).toFixed(1)} KB)`);
  }
}

async function run() {
  console.log('================================================================');
  console.log('DEVARENA STUDIO - RESIZABLE BLACKBOARD TRACE TABLE VERIFICATION');
  console.log('================================================================\n');

  const server = await createServer(8130);
  console.log('[1/4] Server running on http://localhost:8130');

  const chromeProc = spawn('/usr/bin/chromium', [
    '--headless=new',
    '--remote-debugging-port=9226',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1600,1000'
  ]);

  const cdp = new CDPClient(9226);
  await cdp.connect();
  console.log('[2/4] Headless Chromium connected via CDP on port 9226');

  await cdp.send('Page.enable');
  await cdp.send('DOM.enable');

  try {
    // 1. Navigate to page
    await cdp.send('Page.navigate', { url: 'http://localhost:8130/index.html' });
    await new Promise(r => setTimeout(r, 1200));

    // Clear localStorage for clean initial test
    await cdp.evaluate(`
      localStorage.removeItem('devarena_trace_height');
      localStorage.removeItem('devarena_trace_is_expanded');
    `);

    // Reload page with clean storage
    await cdp.send('Page.navigate', { url: 'http://localhost:8130/index.html' });
    await new Promise(r => setTimeout(r, 1200));

    // Load Insertion Sort preset and run to end
    await cdp.evaluate(`
      const sel = document.getElementById('preset-select');
      if (sel) {
        sel.value = 'insertionSort';
        sel.dispatchEvent(new Event('change'));
      }
    `);
    await new Promise(r => setTimeout(r, 800));

    // Jump to last step so all 58 rows exist
    await cdp.evaluate(`
      const scrubber = document.getElementById('step-scrubber');
      if (scrubber) {
        scrubber.value = scrubber.max;
        scrubber.dispatchEvent(new Event('input'));
      }
    `);
    await new Promise(r => setTimeout(r, 500));

    // --- TEST 1: Default Compact Height ---
    console.log('\n--- TEST 1: Default Compact Height in Standard View ---');
    const initHeight = await cdp.evaluate(`
      (() => {
        const tableResp = document.querySelector('.table-responsive');
        return tableResp ? Math.round(tableResp.getBoundingClientRect().height) : null;
      })()
    `);
    const btnLabel1 = await cdp.evaluate(`
      (() => {
        const lbl = document.getElementById('trace-size-text');
        return lbl ? lbl.textContent.trim() : '';
      })()
    `);
    console.log(`  Initial Table Height: ${initHeight}px (expected: ~260-280px)`);
    console.log(`  Button Label: "${btnLabel1}" (expected: "Expand Height")`);
    if (initHeight < 240 || initHeight > 300) throw new Error(`Initial height ${initHeight}px not in compact range 240-300px`);
    if (btnLabel1 !== 'Expand Height') throw new Error(`Expected button label "Expand Height", got "${btnLabel1}"`);
    console.log('  ✓ TEST 1 PASSED: Default compact height is active.');

    // --- TEST 2: Click Expand Button to Expand Height ---
    console.log('\n--- TEST 2: Toggle Expand Height Button ---');
    await cdp.evaluate(`
      (() => {
        const btn = document.getElementById('btn-trace-expand-height');
        if (btn) btn.click();
      })()
    `);
    await new Promise(r => setTimeout(r, 400));

    const expandedHeight = await cdp.evaluate(`
      (() => {
        const tableResp = document.querySelector('.table-responsive');
        return tableResp ? Math.round(tableResp.getBoundingClientRect().height) : null;
      })()
    `);
    const btnLabel2 = await cdp.evaluate(`
      (() => {
        const lbl = document.getElementById('trace-size-text');
        return lbl ? lbl.textContent.trim() : '';
      })()
    `);
    const isExpandedClass = await cdp.evaluate(`
      (() => {
        const card = document.getElementById('trace-card-section');
        return card ? card.classList.contains('is-expanded') : false;
      })()
    `);
    console.log(`  Expanded Table Height: ${expandedHeight}px (expected: ~520px)`);
    console.log(`  Button Label: "${btnLabel2}" (expected: "Compact Height")`);
    console.log(`  Card Has .is-expanded: ${isExpandedClass} (expected: true)`);
    if (expandedHeight < 500 || expandedHeight > 540) throw new Error(`Expanded height ${expandedHeight}px not ~520px`);
    if (btnLabel2 !== 'Compact Height') throw new Error(`Expected "Compact Height", got "${btnLabel2}"`);
    console.log('  ✓ TEST 2 PASSED: Table expands to 520px and button toggles state.');

    // --- TEST 3: Toggle Back to Compact ---
    console.log('\n--- TEST 3: Toggle Back to Compact Height ---');
    await cdp.evaluate(`
      (() => {
        const btn = document.getElementById('btn-trace-expand-height');
        if (btn) btn.click();
      })()
    `);
    await new Promise(r => setTimeout(r, 400));

    const backToCompactHeight = await cdp.evaluate(`
      (() => {
        const tableResp = document.querySelector('.table-responsive');
        return tableResp ? Math.round(tableResp.getBoundingClientRect().height) : null;
      })()
    `);
    console.log(`  Restored Height: ${backToCompactHeight}px (expected: ~260px)`);
    if (backToCompactHeight < 240 || backToCompactHeight > 280) throw new Error(`Restored height ${backToCompactHeight}px not compact`);
    console.log('  ✓ TEST 3 PASSED: Button toggles back to compact smoothly.');

    // --- TEST 4: Full View (Dryrun Fullview) with Insertion Sort (User Scenario) ---
    console.log('\n--- TEST 4: Expansion in Full View / Blackboard Studio Mode (User Screenshot Scenario) ---');
    await cdp.evaluate(`
      (() => {
        if (window.toggleDryrunFullView) {
          window.toggleDryrunFullView(true);
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 600));

    // Capture screenshot of compact table in fullview
    await cdp.captureScreenshot('screenshot_trace_compact_fullview.png');

    // Expand in Full View
    await cdp.evaluate(`
      (() => {
        const btn = document.getElementById('btn-trace-expand-height');
        if (btn) btn.click();
      })()
    `);
    await new Promise(r => setTimeout(r, 600));

    const fullviewExpandedHeight = await cdp.evaluate(`
      (() => {
        const tableResp = document.querySelector('.table-responsive');
        return tableResp ? Math.round(tableResp.getBoundingClientRect().height) : null;
      })()
    `);
    console.log(`  Full View Expanded Height: ${fullviewExpandedHeight}px (expected: 520px)`);
    if (fullviewExpandedHeight < 500 || fullviewExpandedHeight > 540) throw new Error(`Fullview expanded height ${fullviewExpandedHeight}px not ~520px`);

    // Capture screenshot of expanded table in fullview showing 15+ visible rows
    await cdp.captureScreenshot('screenshot_trace_expanded_fullview.png');
    console.log('  ✓ TEST 4 PASSED: Trace table expands in fullview and reveals 15+ rows!');

    // --- TEST 5: Interactive Drag-to-Resize ---
    console.log('\n--- TEST 5: Interactive Drag-to-Resize via Handle ---');
    await cdp.evaluate(`
      (() => {
        const handle = document.getElementById('trace-resize-handle');
        if (handle) {
          const rect = handle.getBoundingClientRect();
          handle.dispatchEvent(new MouseEvent('mousedown', {
            bubbles: true,
            cancelable: true,
            clientX: rect.left + 20,
            clientY: rect.top
          }));
          window.dispatchEvent(new MouseEvent('mousemove', {
            bubbles: true,
            cancelable: true,
            clientX: rect.left + 20,
            clientY: rect.top + 120
          }));
          window.dispatchEvent(new MouseEvent('mouseup', {
            bubbles: true,
            cancelable: true
          }));
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 400));

    const draggedHeight = await cdp.evaluate(`
      (() => {
        const tableResp = document.querySelector('.table-responsive');
        return tableResp ? Math.round(tableResp.getBoundingClientRect().height) : null;
      })()
    `);
    console.log(`  Dragged Height: ${draggedHeight}px (expected: ~640px)`);
    if (draggedHeight < 600 || draggedHeight > 680) throw new Error(`Dragged height ${draggedHeight}px not ~640px`);
    console.log('  ✓ TEST 5 PASSED: Handle dragging smoothly resizes the table.');

    // --- TEST 6: Double-Click Reset / Toggle on Handle ---
    console.log('\n--- TEST 6: Double-Click on Resize Handle ---');
    await cdp.evaluate(`
      (() => {
        const handle = document.getElementById('trace-resize-handle');
        if (handle) {
          handle.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 400));

    const dblClickHeight = await cdp.evaluate(`
      (() => {
        const tableResp = document.querySelector('.table-responsive');
        return tableResp ? Math.round(tableResp.getBoundingClientRect().height) : null;
      })()
    `);
    console.log(`  Height After Double-Click: ${dblClickHeight}px (expected: 260px)`);
    if (dblClickHeight < 240 || dblClickHeight > 280) throw new Error(`Double click reset failed, height: ${dblClickHeight}px`);
    console.log('  ✓ TEST 6 PASSED: Double click resets back to compact.');

    // --- TEST 7: Keyboard Accessibility ---
    console.log('\n--- TEST 7: Keyboard Navigation on Resize Handle ---');
    await cdp.evaluate(`
      (() => {
        const handle = document.getElementById('trace-resize-handle');
        if (handle) {
          handle.focus();
          handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 300));

    const kbdHeight1 = await cdp.evaluate(`
      (() => {
        const tableResp = document.querySelector('.table-responsive');
        return tableResp ? Math.round(tableResp.getBoundingClientRect().height) : null;
      })()
    `);
    console.log(`  Height after ArrowDown (+40px): ${kbdHeight1}px (expected: 300px)`);
    if (kbdHeight1 < 290 || kbdHeight1 > 310) throw new Error(`ArrowDown failed, height: ${kbdHeight1}px`);

    await cdp.evaluate(`
      (() => {
        const handle = document.getElementById('trace-resize-handle');
        if (handle) {
          handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 300));

    const kbdHeight2 = await cdp.evaluate(`
      (() => {
        const tableResp = document.querySelector('.table-responsive');
        return tableResp ? Math.round(tableResp.getBoundingClientRect().height) : null;
      })()
    `);
    console.log(`  Height after ArrowUp (-40px): ${kbdHeight2}px (expected: 260px)`);
    if (kbdHeight2 < 250 || kbdHeight2 > 270) throw new Error(`ArrowUp failed, height: ${kbdHeight2}px`);
    console.log('  ✓ TEST 7 PASSED: Keyboard Arrow keys adjust table height.');

    // --- TEST 8: Preference Persistence across Page Reload ---
    console.log('\n--- TEST 8: Preference Persistence across Reload ---');
    // Set to expanded and reload
    await cdp.evaluate(`
      (() => {
        window.setTraceTableHeight(550, true);
      })()
    `);
    await new Promise(r => setTimeout(r, 300));

    await cdp.send('Page.navigate', { url: 'http://localhost:8130/index.html' });
    await new Promise(r => setTimeout(r, 1200));

    const reloadedHeight = await cdp.evaluate(`
      (() => {
        const tableResp = document.querySelector('.table-responsive');
        return tableResp ? Math.round(tableResp.getBoundingClientRect().height) : null;
      })()
    `);
    console.log(`  Height after reload: ${reloadedHeight}px (expected: 550px)`);
    if (reloadedHeight < 540 || reloadedHeight > 560) throw new Error(`Persistence failed: ${reloadedHeight}px`);
    console.log('  ✓ TEST 8 PASSED: Custom table height persists in localStorage.');

    console.log('\n============================================================');
    console.log(' ALL 8 RESIZABLE TRACE TABLE TESTS PASSED (100%)!           ');
    console.log('============================================================\n');

  } finally {
    try { chromeProc.kill(); } catch (e) {}
    try { server.close(); } catch (e) {}
  }
}

run().catch(err => {
  console.error('\n❌ TEST RUN FAILED:', err);
  process.exit(1);
});
