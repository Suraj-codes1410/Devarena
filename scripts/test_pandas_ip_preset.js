/**
 * DevArena Studio - Pandas IP Preset Headless Verification
 * scripts/test_pandas_ip_preset.js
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

function createServer(port = 8258) {
  return new Promise((resolve) => {
    const mimeTypes = {
      '.html': 'text/html',
      '.js': 'application/javascript',
      '.mjs': 'application/javascript',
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
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cache-Control': 'no-cache, must-revalidate',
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
  constructor(port = 9368) {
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
  console.log('================================================================');
  console.log(' DevArena Studio — Pandas IP Preset Verification');
  console.log('================================================================\n');

  const HTTP_PORT = 8258;
  const CDP_PORT = 9368;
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

    console.log(`Navigating to http://127.0.0.1:${HTTP_PORT}/index.html...`);
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });

    // Wait for ready
    let ready = false;
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 200));
      ready = await cdp.evaluate(`typeof window.PRESETS !== 'undefined' && typeof window.DataStructuresVisualizer !== 'undefined'`);
      if (ready) break;
    }
    if (!ready) throw new Error('DevArena Studio failed to load');
    console.log('✓ DevArena Studio loaded successfully\n');

    console.log('Initializing RealPythonEngine...');
    await cdp.evaluate(`(async () => {
      if (window.RealPythonEngine) {
        await window.RealPythonEngine.init();
      }
    })()`);
    console.log('✓ RealPythonEngine initialized\n');

    console.log('--- Loading preset: ipPandasPlot ---');
    await cdp.evaluate(`(() => {
      if (typeof window.loadPreset === 'function') {
        window.loadPreset("ipPandasPlot");
      } else {
        const chip = document.querySelector('.chip[data-preset="ipPandasPlot"]');
        if (chip) chip.click();
      }
    })()`);

    console.log('Waiting for Pandas + Matplotlib WebAssembly wheels to load & trace...');
    let executionDone = false;
    let pollCount = 0;
    let finalState = null;

    for (let i = 0; i < 150; i++) {
      await new Promise(r => setTimeout(r, 400));
      pollCount++;

      finalState = await cdp.evaluate(`(() => {
        const errorEl = document.querySelector('.error-banner, .runtime-error, #story-error-card');
        const si = document.getElementById('status-indicator');
        const plotImg = document.getElementById('plot-output-img');
        const plotContainer = document.getElementById('plot-image-container');
        const snaps = (window.UI && typeof window.UI.getSnapshots === 'function') ? window.UI.getSnapshots() : (window.snapshots || []);
        const consoleEl = document.getElementById('terminal-output') || document.getElementById('console-output') || document.getElementById('program-output');
        const bodyText = document.body.innerText || '';

        const hasModuleError = bodyText.includes('ModuleNotFoundError') || bodyText.includes('No module named');
        const isSuccess = si && (si.classList.contains('success') || si.textContent.includes('✓'));
        const plotVisible = plotContainer ? (getComputedStyle(plotContainer).display === 'flex') : false;
        const hasPlotSrc = !!(plotImg && plotImg.src && plotImg.src.startsWith('data:image/png;base64'));

        return {
          statusText: si ? si.textContent.trim() : '',
          hasModuleError,
          isSuccess,
          plotVisible,
          hasPlotSrc,
          plotImgLength: plotImg && plotImg.src ? plotImg.src.length : 0,
          snapsCount: snaps.length,
          consoleSnippet: consoleEl ? consoleEl.innerText.substring(0, 200).replace(/\\n/g, ' ') : ''
        };
      })()`);

      if (pollCount % 5 === 0) {
        console.log(`   [Poll ${pollCount * 0.4}s] Snaps: ${finalState.snapsCount}, Status: ${finalState.statusText}, PlotVisible: ${finalState.plotVisible}, HasError: ${finalState.hasModuleError}`);
      }

      if (finalState.hasModuleError) {
        console.error('   ✗ FAILED: ModuleNotFoundError detected!');
        failed++;
        break;
      }

      if (finalState.hasPlotSrc && finalState.snapsCount > 0 && finalState.isSuccess) {
        executionDone = true;
        console.log(`   ✓ Execution completed in ~${(pollCount * 0.4).toFixed(1)}s!`);
        break;
      }
    }

    console.log('\n--- Final Evaluation ---');
    console.log('   ModuleNotFoundError:', finalState.hasModuleError);
    console.log('   Snapshots Count:', finalState.snapsCount);
    console.log('   Plot Image Rendered:', finalState.hasPlotSrc, `(length: ${finalState.plotImgLength})`);
    console.log('   Plot Visible in UI:', finalState.plotVisible);
    console.log('   Console snippet:', finalState.consoleSnippet);

    await cdp.captureScreenshot('screenshot_pandas_dataframe_plot_working.png');

    // Switch to story tab and capture blackboard
    await cdp.evaluate(`(() => {
      const storyBtn = document.getElementById('tab-btn-story');
      if (storyBtn) storyBtn.click();
    })()`);
    await new Promise(r => setTimeout(r, 600));
    await cdp.captureScreenshot('screenshot_pandas_dataframe_story_tab.png');

    if (finalState.hasModuleError || !finalState.hasPlotSrc || finalState.snapsCount === 0) {
      console.error('❌ Pandas IP Preset Verification FAILED');
      process.exit(1);
    } else {
      console.log('\n✅ ALL CHECKS PASSED: Pandas loaded and executed with flawless plot output!');
    }

  } catch (err) {
    console.error('Test harness exception:', err);
    process.exit(1);
  } finally {
    await cdp.close();
    chrome.kill('SIGKILL');
    server.close();
  }
}

runTestSuite();
