/**
 * DevArena Studio - Run Button Overflow & Presets Close Verification Suite
 * scripts/test_run_button_and_presets_close.js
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

function createServer(port = 8245) {
  return new Promise((resolve) => {
    const mimeTypes = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.mjs': 'text/javascript',
      '.css': 'text/css',
      '.json': 'application/json',
      '.png': 'image/png',
      '.wasm': 'application/wasm',
      '.whl': 'application/octet-stream',
      '.zip': 'application/zip',
      '.py': 'text/plain'
    };

    const server = http.createServer((req, res) => {
      let reqPath = req.url.split('?')[0];
      if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
      const filePath = path.join(ROOT, decodeURIComponent(reqPath));

      if (!fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end(`404 Not Found: ${reqPath}`);
        return;
      }

      const stat = fs.statSync(filePath);
      if (stat.isDirectory()) {
        res.writeHead(403);
        res.end('Directory listing forbidden');
        return;
      }

      const ext = path.extname(filePath);
      const contentType = mimeTypes[ext] || 'application/octet-stream';

      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': stat.size,
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Access-Control-Allow-Origin': '*'
      });

      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(port, '127.0.0.1', () => {
      resolve(server);
    });
  });
}

class CDPHarness {
  constructor(port = 9350) {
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
  console.log('DevArena Studio: Run Button Overflow & Presets Close Verification');
  console.log('==========================================================================\n');

  const HTTP_PORT = 8245;
  const CDP_PORT = 9350;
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

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
    await new Promise(r => setTimeout(r, 1200));

    // ------------------------------------------------------------------------
    // Test 1: Verify Run Button is Fully Visible & No Overflow
    // ------------------------------------------------------------------------
    console.log('--- 1. Check Run Button and Action Buttons Visibility ---');
    const runBtnMetrics = await cdp.evaluate(`(() => {
      const runBtn = document.getElementById('btn-run');
      const toggleBtn = document.getElementById('btn-toggle-presets');
      const headerBar = document.querySelector('.editor-header-bar');
      const headerCard = document.querySelector('.editor-card');

      const runRect = runBtn.getBoundingClientRect();
      const toggleRect = toggleBtn.getBoundingClientRect();
      const cardRect = headerCard.getBoundingClientRect();

      return {
        runText: runBtn ? runBtn.textContent.trim() : null,
        runWidth: runRect.width,
        runRight: runRect.right,
        cardRight: cardRect.right,
        runFullyInside: runRect.right <= cardRect.right + 2,
        toggleText: toggleBtn ? toggleBtn.textContent.trim() : null,
        toggleFullyInside: toggleRect.right <= cardRect.right + 2,
        toggleVisible: toggleRect.width > 0 && toggleRect.height > 0
      };
    })()`);

    console.log('   Metrics:', JSON.stringify(runBtnMetrics));

    if (runBtnMetrics.runFullyInside) {
      console.log('   ✓ PASS: Run button is fully inside the card container with NO overflow');
    } else {
      console.error(`   ✗ FAIL: Run button overflows card (runRight=${runBtnMetrics.runRight}, cardRight=${runBtnMetrics.cardRight})`);
      failed++;
    }

    if (runBtnMetrics.toggleVisible && runBtnMetrics.toggleFullyInside) {
      console.log('   ✓ PASS: Toggle Presets button is completely visible and inside container');
    } else {
      console.error('   ✗ FAIL: Toggle presets button is clipped or hidden');
      failed++;
    }

    // Capture screenshot of expanded state
    await cdp.captureScreenshot('screenshot_run_button_no_overflow.png');

    // ------------------------------------------------------------------------
    // Test 2: Close Presets via Drawer Close Button [ ✕ Close ]
    // ------------------------------------------------------------------------
    console.log('\n--- 2. Close Presets Drawer via [ ✕ Close ] button ---');
    const closeBtnState = await cdp.evaluate(`(() => {
      const closeBtn = document.getElementById('btn-close-presets');
      const shelf = document.getElementById('preset-shelf');

      const wasCollapsedBefore = shelf.classList.contains('collapsed');
      if (closeBtn) closeBtn.click();
      const isCollapsedAfter = shelf.classList.contains('collapsed');

      const toggleBtn = document.getElementById('btn-toggle-presets');

      return {
        closeBtnExists: !!closeBtn,
        wasCollapsedBefore,
        isCollapsedAfter,
        shelfDisplay: window.getComputedStyle(shelf).display,
        toggleBtnText: toggleBtn ? toggleBtn.textContent.trim() : ''
      };
    })()`);

    console.log('   Close button test:', JSON.stringify(closeBtnState));
    if (closeBtnState.closeBtnExists && !closeBtnState.wasCollapsedBefore && closeBtnState.isCollapsedAfter && closeBtnState.shelfDisplay === 'none') {
      console.log('   ✓ PASS: [ ✕ Close ] button successfully collapsed the preset shelf');
    } else {
      console.error('   ✗ FAIL: Preset shelf did not collapse properly');
      failed++;
    }

    // Capture screenshot of closed presets state
    await cdp.captureScreenshot('screenshot_presets_closed.png');

    // ------------------------------------------------------------------------
    // Test 3: Re-Open Presets via Header Button [ ▾ Presets ]
    // ------------------------------------------------------------------------
    console.log('\n--- 3. Re-Open Presets Drawer via Header Toggle Button ---');
    const reOpenState = await cdp.evaluate(`(() => {
      const toggleBtn = document.getElementById('btn-toggle-presets');
      if (toggleBtn) toggleBtn.click();
      const shelf = document.getElementById('preset-shelf');

      return {
        isCollapsed: shelf.classList.contains('collapsed'),
        shelfDisplay: window.getComputedStyle(shelf).display,
        toggleBtnText: toggleBtn ? toggleBtn.textContent.trim() : ''
      };
    })()`);

    console.log('   Re-open state:', JSON.stringify(reOpenState));
    if (!reOpenState.isCollapsed && reOpenState.shelfDisplay !== 'none') {
      console.log('   ✓ PASS: Presets drawer reopened successfully');
    } else {
      console.error('   ✗ FAIL: Presets drawer failed to reopen');
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 4: Re-Close Presets via Header Button [ ▲ Close Presets ]
    // ------------------------------------------------------------------------
    console.log('\n--- 4. Re-Close Presets Drawer via Header Button ---');
    const reCloseState = await cdp.evaluate(`(() => {
      const toggleBtn = document.getElementById('btn-toggle-presets');
      if (toggleBtn) toggleBtn.click();
      const shelf = document.getElementById('preset-shelf');

      return {
        isCollapsed: shelf.classList.contains('collapsed'),
        shelfDisplay: window.getComputedStyle(shelf).display,
        toggleBtnText: toggleBtn ? toggleBtn.textContent.trim() : ''
      };
    })()`);

    console.log('   Re-close state:', JSON.stringify(reCloseState));
    if (reCloseState.isCollapsed && reCloseState.shelfDisplay === 'none') {
      console.log('   ✓ PASS: Presets drawer closed cleanly via header toggle button');
    } else {
      console.error('   ✗ FAIL: Presets drawer failed to close via header button');
      failed++;
    }

    console.log('\n==========================================================================');
    if (failed === 0) {
      console.log('✓ ALL RUN BUTTON OVERFLOW & PRESETS CLOSE VERIFICATIONS PASSED (100%)');
    } else {
      console.error(`✗ TEST SUITE FAILED WITH ${failed} ERRORS`);
    }
    console.log('==========================================================================\n');

  } catch (err) {
    console.error('Test Suite encountered unhandled exception:', err);
    failed++;
  } finally {
    await cdp.close();
    chrome.kill();
    server.close();
    if (failed > 0) process.exit(1);
  }
}

runTestSuite();
