/**
 * DevArena Studio - "Dry Run in Studio Editor" Button Verification Test
 * scripts/test_dry_run_interview_button.js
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

function createServer(port = 8266) {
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
  constructor(port = 9376) {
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
  console.log(' DevArena Studio — "Dry Run in Studio Editor" Button Test');
  console.log('================================================================\n');

  const HTTP_PORT = 8266;
  const CDP_PORT = 9376;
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
      ready = await cdp.evaluate(`typeof window.UI !== 'undefined' && typeof window.INTERVIEW_QUESTIONS !== 'undefined'`);
      if (ready) break;
    }
    if (!ready) throw new Error('DevArena Studio failed to load');
    console.log('✓ DevArena Studio loaded successfully\n');

    // ------------------------------------------------------------------------
    // Step 1: Navigate to "Interview Questions" tab
    // ------------------------------------------------------------------------
    console.log('--- 1. Navigating to Interview Questions tab ---');
    await cdp.evaluate(`(() => {
      const tabBtn = document.getElementById('tab-btn-interview');
      if (tabBtn) tabBtn.click();
    })()`);
    await new Promise(r => setTimeout(r, 500));

    // Capture screenshot of Interview tab before clicking
    await cdp.captureScreenshot('screenshot_interview_tab_before_click.png');

    // ------------------------------------------------------------------------
    // Step 2: Click "▶ Dry Run in Studio Editor" for Next Greater Element I
    // ------------------------------------------------------------------------
    console.log('--- 2. Clicking "▶ Dry Run in Studio Editor" for Next Greater Element I ---');
    const clickResult = await cdp.evaluate(`(() => {
      const btn = document.querySelector('.btn-load-interview-code[data-id="iq-monotonic-stack-next-greater"]');
      if (!btn) return { found: false };
      btn.click();
      return { found: true };
    })()`);

    console.log('   Button found & clicked:', clickResult.found);
    if (!clickResult.found) {
      console.error('   ✗ FAIL: Button .btn-load-interview-code[data-id="iq-monotonic-stack-next-greater"] not found!');
      failed++;
    }

    // Wait for code load, tab switch, and execution to settle
    await new Promise(r => setTimeout(r, 1200));

    // ------------------------------------------------------------------------
    // Step 3: Verify editor code, loaded tag, active tab, and execution snapshots
    // ------------------------------------------------------------------------
    console.log('--- 3. Verifying Editor Code and Live Execution ---');
    const editorState = await cdp.evaluate(`(() => {
      const codeInput = document.getElementById('code-input');
      const loadedTag = document.getElementById('editor-loaded-tag');
      const storyTab = document.getElementById('tab-btn-story');
      const interviewTab = document.getElementById('tab-btn-interview');
      const snaps = (window.UI && typeof window.UI.getSnapshots === 'function') ? window.UI.getSnapshots() : (window.snapshots || []);
      const curSnap = (window.UI && typeof window.UI.getCurrentSnapshot === 'function') ? window.UI.getCurrentSnapshot() : null;

      return {
        codeLength: codeInput ? codeInput.value.length : 0,
        hasNGECode: codeInput ? codeInput.value.includes('def next_greater_elements(nums):') : false,
        loadedTagText: loadedTag ? loadedTag.textContent : '',
        isStoryActive: storyTab ? storyTab.classList.contains('active') : false,
        isInterviewActive: interviewTab ? interviewTab.classList.contains('active') : false,
        totalSnapshots: snaps.length,
        currentStep: curSnap ? curSnap.step : 0
      };
    })()`);

    console.log('   State after Dry Run click:');
    console.log('   - Has NGE Code:', editorState.hasNGECode, `(${editorState.codeLength} chars)`);
    console.log('   - Loaded Tag:', editorState.loadedTagText);
    console.log('   - Story Tab Active:', editorState.isStoryActive);
    console.log('   - Total Snapshots:', editorState.totalSnapshots);
    console.log('   - Current Step:', editorState.currentStep);

    if (editorState.hasNGECode && editorState.isStoryActive && editorState.totalSnapshots > 0) {
      console.log('   ✓ PASS: Solution code loaded into editor, switched to Story tab, and executed trace successfully!');
    } else {
      console.error('   ✗ FAIL: Dry Run failed to load code or execute trace!');
      failed++;
    }

    // Capture screenshot of Story & Blackboard tab with the loaded Next Greater Element solution
    await cdp.captureScreenshot('screenshot_dry_run_interview_loaded_success.png');

    // ------------------------------------------------------------------------
    // Step 4: Verify Case Studies "Dry Run" button as well
    // ------------------------------------------------------------------------
    console.log('\n--- 4. Testing Case Studies "Dry Run" button ---');
    await cdp.evaluate(`(() => {
      const tabBtn = document.getElementById('tab-btn-cases');
      if (tabBtn) tabBtn.click();
    })()`);
    await new Promise(r => setTimeout(r, 500));

    const caseClickRes = await cdp.evaluate(`(() => {
      const btn = document.querySelector('.btn-load-case-code');
      if (!btn) return { found: false };
      const id = btn.getAttribute('data-id');
      btn.click();
      return { found: true, id };
    })()`);

    console.log('   Case Study button clicked:', caseClickRes);
    await new Promise(r => setTimeout(r, 1200));

    const caseState = await cdp.evaluate(`(() => {
      const codeInput = document.getElementById('code-input');
      const loadedTag = document.getElementById('editor-loaded-tag');
      const storyTab = document.getElementById('tab-btn-story');
      const snaps = (window.UI && typeof window.UI.getSnapshots === 'function') ? window.UI.getSnapshots() : (window.snapshots || []);

      return {
        codeLength: codeInput ? codeInput.value.length : 0,
        loadedTagText: loadedTag ? loadedTag.textContent : '',
        isStoryActive: storyTab ? storyTab.classList.contains('active') : false,
        totalSnapshots: snaps.length
      };
    })()`);

    console.log('   Case Study state after click:');
    console.log('   - Code Length:', caseState.codeLength);
    console.log('   - Loaded Tag:', caseState.loadedTagText);
    console.log('   - Story Tab Active:', caseState.isStoryActive);
    console.log('   - Total Snapshots:', caseState.totalSnapshots);

    if (caseState.codeLength > 0 && caseState.isStoryActive && caseState.totalSnapshots > 0) {
      console.log('   ✓ PASS: Case Study dry-run button loaded code and executed trace!');
    } else {
      console.error('   ✗ FAIL: Case Study dry-run failed!');
      failed++;
    }

    if (failed === 0) {
      console.log('\n================================================================');
      console.log('✅ ALL TESTS PASSED: "Dry Run in Studio Editor" buttons working!');
      console.log('================================================================');
    } else {
      console.error(`\n❌ ${failed} tests failed!`);
      process.exit(1);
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
