const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SCREENSHOT_DIR = path.join(ROOT, 'screenshots');
const ARTIFACT_DIR = '/home/suraj/.gemini/antigravity-cli/brain/9936eb4d-ecdc-4e52-91bf-a5979b8a8f20';

function createServer(port = 8135) {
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
        '.css': 'text/css',
        '.json': 'application/json',
        '.wasm': 'application/wasm',
        '.zip': 'application/zip',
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
  constructor(port = 9228) {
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

  async captureClip(filename, clip) {
    const res = await this.send('Page.captureScreenshot', { format: 'png', clip });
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
  const server = await createServer(8135);
  const chromeProc = spawn('/usr/bin/chromium', [
    '--headless=new',
    '--remote-debugging-port=9228',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1600,1000'
  ]);

  const cdp = new CDPClient(9228);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('DOM.enable');

  try {
    await cdp.send('Page.navigate', { url: 'http://localhost:8135/index.html' });
    await new Promise(r => setTimeout(r, 1200));

    // Clear saved storage
    await cdp.evaluate(`
      localStorage.removeItem('devarena_trace_height');
      localStorage.removeItem('devarena_trace_is_expanded');
    `);

    // Reload page
    await cdp.send('Page.navigate', { url: 'http://localhost:8135/index.html' });
    await new Promise(r => setTimeout(r, 1200));

    // Select Insertion Sort preset
    await cdp.evaluate(`
      (() => {
        const sel = document.getElementById('preset-select');
        if (sel) {
          sel.value = 'insertionSort';
          sel.dispatchEvent(new Event('change'));
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 800));

    // Scrubber to max step
    await cdp.evaluate(`
      (() => {
        const scrubber = document.getElementById('step-scrubber');
        if (scrubber) {
          scrubber.value = scrubber.max;
          scrubber.dispatchEvent(new Event('input'));
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 500));

    // Enter Full View
    await cdp.evaluate(`
      (() => {
        if (window.toggleDryrunFullView) {
          window.toggleDryrunFullView(true);
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 600));

    // 1. Zoom in on Trace Card Header with Expand Button in COMPACT state
    const headerRect = await cdp.evaluate(`
      (() => {
        const header = document.querySelector('.trace-card-header');
        if (!header) return null;
        const r = header.getBoundingClientRect();
        return { x: r.left - 10, y: r.top - 10, width: r.width + 20, height: r.height + 20, scale: 1 };
      })()
    `);
    if (headerRect) {
      await cdp.captureClip('screenshot_button_expand_header.png', headerRect);
    }

    // 2. Full Trace Card in COMPACT state (including button and table)
    const cardRectCompact = await cdp.evaluate(`
      (() => {
        const card = document.getElementById('trace-card-section');
        if (!card) return null;
        const r = card.getBoundingClientRect();
        return { x: r.left - 5, y: r.top - 5, width: r.width + 10, height: r.height + 10, scale: 1 };
      })()
    `);
    if (cardRectCompact) {
      await cdp.captureClip('screenshot_trace_card_compact_focus.png', cardRectCompact);
    }

    // Now click the expand button
    await cdp.evaluate(`
      (() => {
        const btn = document.getElementById('btn-trace-expand-height');
        if (btn) btn.click();
      })()
    `);
    await new Promise(r => setTimeout(r, 600));

    // 3. Zoom in on Trace Card Header with Compact Button in EXPANDED state
    const headerRectExpanded = await cdp.evaluate(`
      (() => {
        const header = document.querySelector('.trace-card-header');
        if (!header) return null;
        const r = header.getBoundingClientRect();
        return { x: r.left - 10, y: r.top - 10, width: r.width + 20, height: r.height + 20, scale: 1 };
      })()
    `);
    if (headerRectExpanded) {
      await cdp.captureClip('screenshot_button_compact_header.png', headerRectExpanded);
    }

    // 4. Full Trace Card in EXPANDED state (showing 15 rows + active amber button + resize handle)
    const cardRectExpanded = await cdp.evaluate(`
      (() => {
        const card = document.getElementById('trace-card-section');
        if (!card) return null;
        const r = card.getBoundingClientRect();
        return { x: r.left - 5, y: r.top - 5, width: r.width + 10, height: r.height + 10, scale: 1 };
      })()
    `);
    if (cardRectExpanded) {
      await cdp.captureClip('screenshot_trace_card_expanded_focus.png', cardRectExpanded);
    }

    console.log('Done capturing all button screenshots!');
  } finally {
    try { chromeProc.kill(); } catch (e) {}
    try { server.close(); } catch (e) {}
  }
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
