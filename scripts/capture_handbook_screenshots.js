/**
 * DevArena Studio - Capture Visual Screenshots for User Handbook
 * scripts/capture_handbook_screenshots.js
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SCREENSHOT_DIR = path.join(ROOT, 'screenshots', 'handbook');
const ARTIFACT_DIR = path.join('/home/suraj/.gemini/antigravity-cli/brain/9936eb4d-ecdc-4e52-91bf-a5979b8a8f20', 'handbook');

if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

function createServer(port = 8361) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let reqPath = req.url.split('?')[0];
      if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
      const filePath = path.join(ROOT, decodeURIComponent(reqPath));

      if (!fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
        return;
      }

      const ext = path.extname(filePath);
      const mimeTypes = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.wasm': 'application/wasm',
        '.png': 'image/png'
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
  constructor(port = 9491) {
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
          const info = await res.json();
          wsUrl = info.webSocketDebuggerUrl;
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

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(`Browser Eval Exception: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result ? res.result.value : undefined;
  }

  async captureElement(filename, selector, padding = 4) {
    const rect = await this.evaluate(`(() => {
      const el = document.querySelector('${selector}');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return null;
      return {
        x: Math.max(0, r.left - ${padding}),
        y: Math.max(0, r.top - ${padding}),
        width: Math.min(window.innerWidth - r.left, r.width + (${padding} * 2)),
        height: r.height + (${padding} * 2),
        scale: 1
      };
    })()`);

    if (!rect) {
      console.warn(`  ⚠️ Could not find or element is zero-sized: ${selector}`);
      return null;
    }

    const res = await this.send('Page.captureScreenshot', { format: 'png', clip: rect });
    const buffer = Buffer.from(res.data, 'base64');
    const localPath = path.join(SCREENSHOT_DIR, filename);
    const artifactPath = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(localPath, buffer);
    fs.writeFileSync(artifactPath, buffer);
    console.log(`  📸 Saved: ${filename} (${rect.width.toFixed(0)}x${rect.height.toFixed(0)}px, ${(buffer.length / 1024).toFixed(1)} KB)`);
    return localPath;
  }
}

async function main() {
  const HTTP_PORT = 8361;
  const CDP_PORT = 9491;

  console.log('1. Starting HTTP Server on port', HTTP_PORT);
  const server = await createServer(HTTP_PORT);

  console.log('2. Launching Headless Chromium on CDP port', CDP_PORT);
  const chrome = spawn('chromium', [
    `--remote-debugging-port=${CDP_PORT}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1560,1100'
  ], { stdio: 'ignore' });

  const cdp = new CDPClient(CDP_PORT);

  try {
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('DOM.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1560,
      height: 1100,
      deviceScaleFactor: 1.5, // Crisp 1.5x Retina rendering for handbook
      mobile: false
    });

    console.log('3. Loading DevArena Studio...');
    await cdp.send('Page.navigate', { url: `http://localhost:${HTTP_PORT}/index.html` });
    await new Promise(r => setTimeout(r, 1500));

    // Verify ready
    const ready = await cdp.evaluate(`typeof window.UI !== 'undefined' && typeof window.PRESETS !== 'undefined'`);
    if (!ready) throw new Error('Studio failed to load');
    console.log('✓ DevArena Studio loaded');

    // 1. Top Header Navigation Bar
    console.log('\n--- Capturing Top Header & Controls ---');
    await cdp.captureElement('btn_header_full.png', 'header', 6);
    await cdp.captureElement('btn_mode_toggle.png', '.toggle-group', 4);
    await cdp.captureElement('btn_present_mode.png', '#btn-present-mode', 4);
    await cdp.captureElement('btn_header_tools.png', '.header-actions', 4);

    // 2. Editor Toolbar (Run & Trace, Presets, Custom Program)
    console.log('\n--- Capturing Editor Action Buttons ---');
    await cdp.captureElement('btn_run_trace.png', '#btn-run', 4);
    await cdp.captureElement('btn_editor_toolbar.png', '.editor-header-bar', 4);
    await cdp.captureElement('btn_custom_program.png', '#btn-custom-program', 4);

    // 3. Player Bar Controls (Scrubber, Step buttons, Speed)
    console.log('\n--- Capturing Timeline Player & Scrubber ---');
    await cdp.captureElement('player_controls.png', '.player-card', 6);
    await cdp.captureElement('player_buttons_group.png', '.player-btn-group', 4);
    await cdp.captureElement('player_scrubber_wrap.png', '.scrubber-wrap', 4);
    await cdp.captureElement('player_speed_select.png', '#speed-select', 4);

    // 4. Tab Navigation Bar
    console.log('\n--- Capturing Studio Navigation Tabs ---');
    await cdp.captureElement('tab_navigation_bar.png', '.tab-bar-wrap', 6);

    // 5. Memory Boxes & List Aliasing Visualizer
    console.log('\n--- Capturing List Aliasing Trap Visualizer ---');
    await cdp.evaluate(`(() => {
      const sel = document.getElementById('preset-select');
      if (sel) {
        sel.value = 'aliasing';
        sel.dispatchEvent(new Event('change'));
      }
    })()`);
    await new Promise(r => setTimeout(r, 600));

    // Step forward to step 4 where b.append(30) executes
    await cdp.evaluate(`(() => {
      if (window.UI && typeof window.UI.renderSnapshot === 'function' && window.snapshots) {
        window.UI.renderSnapshot(window.snapshots.length - 1);
      }
    })()`);
    await new Promise(r => setTimeout(r, 400));
    await cdp.captureElement('memory_aliasing_trap.png', '#memory-boxes-container', 8);

    // 6. Blackboard Trace Table
    console.log('\n--- Capturing CBSE Blackboard Trace Table ---');
    await cdp.captureElement('blackboard_trace_table.png', '#trace-card-section', 8);

    // 7. Live Code Flowchart
    console.log('\n--- Capturing Live Code Flowchart ---');
    await cdp.evaluate(`document.getElementById('tab-btn-ast').click()`);
    await new Promise(r => setTimeout(r, 500));
    await cdp.captureElement('flowchart_live_panel.png', '#tab-content-ast', 8);

    // 8. Interview Questions Tab
    console.log('\n--- Capturing Interview Questions Tab ---');
    await cdp.evaluate(`document.getElementById('tab-btn-interview').click()`);
    await new Promise(r => setTimeout(r, 500));
    await cdp.captureElement('interview_questions_panel.png', '#tab-content-interview', 8);

    // 9. Dedicated DataFrame & Monospace Output
    console.log('\n--- Capturing Pandas DataFrame Memory Card & Clean Monospace Console ---');
    const pandasCode = `import pandas as pd

data = {
    'Name': ['Alice', 'Bob', 'Charlie'],
    'Age': [25, 30, 35],
    'City': ['New York', 'London', 'Paris']
}
df = pd.DataFrame(data)
print(df)`;

    await cdp.evaluate(`document.getElementById('tab-btn-story').click()`);
    await cdp.evaluate(`(() => {
      document.getElementById('code-input').value = ${JSON.stringify(pandasCode)};
      document.getElementById('btn-run').click();
    })()`);

    // Wait for Real Python execution
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 300));
      const status = await cdp.evaluate(`document.getElementById('status-indicator')?.textContent || ''`);
      if (status.includes('✓')) break;
    }

    // Step to last step
    await cdp.evaluate(`(() => {
      if (window.UI && typeof window.UI.renderSnapshot === 'function' && window.snapshots) {
        window.UI.renderSnapshot(window.snapshots.length - 1);
      }
    })()`);
    await new Promise(r => setTimeout(r, 400));
    await cdp.captureElement('dataframe_memory_card.png', '#memory-boxes-container', 8);
    await cdp.captureElement('console_output_monospace.png', '.console-card', 6);

    // 10. Modals: CBSE Lab Record Modal
    console.log('\n--- Capturing CBSE Lab Record Modal ---');
    await cdp.evaluate(`document.getElementById('btn-open-labsheet').click()`);
    await new Promise(r => setTimeout(r, 400));
    await cdp.captureElement('modal_lab_record.png', '#modal-labsheet .modal-card', 8);
    await cdp.evaluate(`document.getElementById('btn-close-labsheet')?.click() || document.getElementById('modal-labsheet').classList.remove('show')`);
    await new Promise(r => setTimeout(r, 300));

    // 11. Modal: Concept Bridge
    console.log('\n--- Capturing Concept Bridge Modal ---');
    await cdp.evaluate(`document.getElementById('btn-open-concepts').click()`);
    await new Promise(r => setTimeout(r, 400));
    await cdp.captureElement('modal_concept_bridge.png', '#modal-concepts .modal-card', 8);

    console.log('\n========================================================');
    console.log(' ALL HANDBOOK BUTTON & COMPONENT SCREENSHOTS CAPTURED!');
    console.log('========================================================');

  } finally {
    if (cdp.ws) cdp.ws.close();
    chrome.kill('SIGKILL');
    server.close();
  }
}

main().catch(err => {
  console.error('FAILED:', err);
  process.exit(1);
});
