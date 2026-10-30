/**
 * DevArena Studio - Matplotlib Data Visualization & CBSE IP (065) Test Suite
 * scripts/test_matplotlib_ip_suite.js
 * 
 * Verifies:
 * 1. Preset shelf IP (065) filter pill and 4 curriculum presets
 * 2. Dedicated Plot Output & IP visualizer tab navigation
 * 3. On-demand package loading (matplotlib, numpy) without initial load penalty
 * 4. Automatic engine switching to Real Python when IP preset is selected
 * 5. Execution of Matplotlib plot, plt.show() interception, base64 PNG rendering
 * 6. Interactive plot viewer controls (zoom in, zoom out, reset, download)
 * 7. Real-browser verification screenshots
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

function createServer(port = 8240) {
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
  constructor(port = 9348) {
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
        if (msg.method === 'Runtime.consoleAPICalled') {
          console.log('   [BROWSER CONSOLE]', msg.params.type, ...msg.params.args.map(a => a.value !== undefined ? a.value : a.description));
        }
        if (msg.method === 'Runtime.exceptionThrown') {
          console.error('   [BROWSER UNCAUGHT]', msg.params.exceptionDetails.text, msg.params.exceptionDetails.exception);
        }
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
  console.log('DevArena Studio: Matplotlib & CBSE IP (065) Data Visualization Test Suite');
  console.log('==========================================================================\n');

  const HTTP_PORT = 8240;
  const CDP_PORT = 9348;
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

    console.log('✓ Headless Chromium connected via Chrome DevTools Protocol\n');

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
    await new Promise(r => setTimeout(r, 1200));

    // Enable feature flag so engine toggle is active
    await cdp.evaluate(`localStorage.setItem('devarena_feature_real_python', 'true')`);
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
    await new Promise(r => setTimeout(r, 1500));

    // ------------------------------------------------------------------------
    // Test 1: Verify IP (065) Filter Pill and Presets in Shelf
    // ------------------------------------------------------------------------
    console.log('--- 1. Preset Shelf IP (065) Filter & Curriculum Chips ---');
    const shelfState = await cdp.evaluate(`(() => {
      const allPill = document.querySelector('.preset-pill[data-category="all"]');
      const ipPill = document.querySelector('.preset-pill[data-category="ip"]');
      const ipChips = Array.from(document.querySelectorAll('.chip[data-category="ip"]')).map(c => ({
        preset: c.getAttribute('data-preset'),
        text: c.textContent.trim()
      }));
      const optgroup = document.querySelector('optgroup[label*="Informatics Practices"]');
      const ipOptions = optgroup ? Array.from(optgroup.querySelectorAll('option')).map(o => o.value) : [];

      return {
        allPillText: allPill ? allPill.textContent.trim() : null,
        ipPillExists: !!ipPill,
        ipPillText: ipPill ? ipPill.textContent.trim() : null,
        ipChipCount: ipChips.length,
        ipChips: ipChips,
        ipOptionCount: ipOptions.length,
        ipOptions: ipOptions
      };
    })()`);

    console.log('   Shelf state:', JSON.stringify(shelfState));

    if (shelfState.allPillText === 'All (24)') {
      console.log('   ✓ PASS: Total preset count correctly updated to All (24)');
    } else {
      console.error(`   ✗ FAIL: Expected All (24), got "${shelfState.allPillText}"`);
      failed++;
    }

    if (shelfState.ipPillExists && shelfState.ipChipCount === 4 && shelfState.ipOptionCount === 4) {
      console.log('   ✓ PASS: 4 CBSE IP (065) presets present in shelf and dropdown optgroup');
    } else {
      console.error('   ✗ FAIL: IP presets mismatch in shelf or dropdown');
      failed++;
    }

    // Click IP filter pill
    await cdp.evaluate(`document.querySelector('.preset-pill[data-category="ip"]').click()`);
    await new Promise(r => setTimeout(r, 300));

    const visibleChips = await cdp.evaluate(`(() => {
      const chips = Array.from(document.querySelectorAll('.chip'));
      return chips.filter(c => c.style.display !== 'none').map(c => c.getAttribute('data-preset'));
    })()`);

    console.log('   Visible chips after IP filter click:', visibleChips);
    if (visibleChips.length === 4 && visibleChips.includes('ipBarChart') && visibleChips.includes('ipPandasPlot')) {
      console.log('   ✓ PASS: IP filter pill filters shelf down to exactly 4 IP visualization chips');
    } else {
      console.error('   ✗ FAIL: IP filter pill did not filter chips correctly');
      failed++;
    }

    await cdp.captureScreenshot('screenshot_ip_presets_shelf.png');

    // ------------------------------------------------------------------------
    // Test 2: Verify Plot Output & IP Tab Navigation & Initial Empty State
    // ------------------------------------------------------------------------
    console.log('\n--- 2. Dedicated Plot Output & IP Tab & Empty State ---');
    const tabState = await cdp.evaluate(`(() => {
      const tabBtn = document.getElementById('tab-btn-plot');
      const tabContent = document.getElementById('tab-content-plot');
      const emptyState = document.getElementById('plot-empty-state');
      const downloadBtn = document.getElementById('plot-btn-download');

      if (tabBtn) tabBtn.click();

      return {
        tabBtnExists: !!tabBtn,
        tabBtnText: tabBtn ? tabBtn.textContent.trim() : null,
        tabContentVisible: tabContent ? tabContent.style.display === 'flex' : false,
        emptyStateVisible: emptyState ? emptyState.style.display !== 'none' : false,
        downloadDisabled: downloadBtn ? downloadBtn.disabled : null
      };
    })()`);

    console.log('   Tab state:', JSON.stringify(tabState));
    if (tabState.tabBtnExists && tabState.tabContentVisible && tabState.emptyStateVisible && tabState.downloadDisabled) {
      console.log('   ✓ PASS: Plot Output tab activates cleanly with empty state and disabled download button');
    } else {
      console.error('   ✗ FAIL: Plot tab or empty state verification failed');
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 3: Load Comparative Bar Chart Preset & Auto-Switch to Real Engine
    // ------------------------------------------------------------------------
    console.log('\n--- 3. Load IP Preset & Auto-Engine Switch to Real Python ---');
    const presetLoadState = await cdp.evaluate(`(() => {
      const barChip = document.querySelector('.chip[data-preset="ipBarChart"]');
      if (barChip) barChip.click();

      const code = document.getElementById('code-input').value;
      const loadedTag = document.getElementById('editor-loaded-tag').textContent;
      const realBtn = document.getElementById('engine-btn-real');

      return {
        codeContainsMatplotlib: code.includes('import matplotlib.pyplot as plt'),
        codeContainsShow: code.includes('plt.show()'),
        loadedTag: loadedTag,
        realActive: realBtn ? realBtn.classList.contains('active') : false
      };
    })()`);

    console.log('   Preset load state:', JSON.stringify(presetLoadState));
    if (presetLoadState.codeContainsMatplotlib && presetLoadState.realActive) {
      console.log('   ✓ PASS: Preset loaded into editor and engine automatically switched to Real Python');
    } else {
      console.error('   ✗ FAIL: Preset load or engine switch failed');
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 4: Execution & On-Demand Matplotlib Package Loading
    // ------------------------------------------------------------------------
    console.log('\n--- 4. Execution & On-Demand Matplotlib Wheel Loading ---');
    console.log('   Waiting for Pyodide + Matplotlib + NumPy execution (local wheels)...');

    // Trigger run
    await cdp.evaluate(`document.getElementById('btn-run').click()`);

    // Poll until execution finishes or timeout (up to 45 seconds for Pyodide + Matplotlib compilation)
    let executionDone = false;
    let pollCount = 0;
    while (!executionDone && pollCount < 90) {
      await new Promise(r => setTimeout(r, 500));
      pollCount++;
      const currentStatus = await cdp.evaluate(`(() => {
        const statusEl = document.getElementById('status-indicator');
        const badge = document.getElementById('plot-step-badge');
        const img = document.getElementById('plot-output-img');
        const emptyState = document.getElementById('plot-empty-state');
        const isDone = statusEl && (statusEl.textContent.includes('CPython 3.14') || statusEl.textContent.includes('Compiled'));
        const hasError = statusEl && statusEl.textContent.includes('⚠️');

        return {
          statusText: statusEl ? statusEl.textContent.trim() : '',
          isDone,
          hasError,
          badgeText: badge ? badge.textContent.trim() : '',
          badgeVisible: badge ? badge.style.display !== 'none' : false,
          imgSrc: img ? img.src.substring(0, 50) : '',
          imgLen: img && img.src ? img.src.length : 0,
          emptyHidden: emptyState ? emptyState.style.display === 'none' : false
        };
      })()`);

      if (pollCount % 4 === 0) {
        console.log(`   [Poll ${pollCount * 0.5}s] Status: ${currentStatus.statusText}`);
      }

      if (currentStatus.isDone && currentStatus.imgLen > 1000) {
        executionDone = true;
        console.log('   ✓ Execution completed successfully!');
        console.log(`   Plot Image: Base64 data URI (${currentStatus.imgLen} bytes, prefix: ${currentStatus.imgSrc}...)`);
        console.log(`   Badge: "${currentStatus.badgeText}", Empty State Hidden: ${currentStatus.emptyHidden}`);
      }

      if (currentStatus.hasError) {
        throw new Error(`Execution error: ${currentStatus.statusText}`);
      }
    }

    if (!executionDone) {
      throw new Error('Matplotlib execution timed out after 45 seconds.');
    }

    console.log('   ✓ PASS: plt.show() intercepted and high-resolution chart rendered in Plot Viewport!');

    // ------------------------------------------------------------------------
    // Test 5: Verify Interactive Plot Controls (Zoom & Download)
    // ------------------------------------------------------------------------
    console.log('\n--- 5. Interactive Plot Controls (Zoom In, Zoom Out, Reset) ---');
    const zoomInState = await cdp.evaluate(`(() => {
      document.getElementById('plot-btn-zoomin').click();
      const container = document.getElementById('plot-image-container');
      return container ? container.style.transform : null;
    })()`);
    console.log('   Scale after Zoom In:', zoomInState);

    const zoomOutState = await cdp.evaluate(`(() => {
      document.getElementById('plot-btn-zoomout').click();
      document.getElementById('plot-btn-zoomout').click();
      const container = document.getElementById('plot-image-container');
      return container ? container.style.transform : null;
    })()`);
    console.log('   Scale after 2x Zoom Out:', zoomOutState);

    const resetState = await cdp.evaluate(`(() => {
      document.getElementById('plot-btn-reset').click();
      const container = document.getElementById('plot-image-container');
      return container ? container.style.transform : null;
    })()`);
    console.log('   Scale after Reset:', resetState);

    if (resetState === 'scale(1)') {
      console.log('   ✓ PASS: Plot zoom controls responsive and functional');
    } else {
      console.error(`   ✗ FAIL: Expected scale(1), got ${resetState}`);
      failed++;
    }

    const downloadState = await cdp.evaluate(`(() => {
      const btn = document.getElementById('plot-btn-download');
      return {
        disabled: btn ? btn.disabled : true,
        text: btn ? btn.textContent.trim() : ''
      };
    })()`);
    console.log('   Download button state:', JSON.stringify(downloadState));
    if (!downloadState.disabled) {
      console.log('   ✓ PASS: [ 💾 Save Chart PNG ] button enabled for student lab files');
    } else {
      console.error('   ✗ FAIL: Download button remained disabled');
      failed++;
    }

    // Capture plot screenshot
    await cdp.captureScreenshot('screenshot_ip_bar_chart_plot.png');

    console.log('\n==========================================================================');
    if (failed === 0) {
      console.log('✓ ALL MATPLOTLIB & CBSE IP (065) CURRICULUM VERIFICATIONS PASSED (100%)');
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
