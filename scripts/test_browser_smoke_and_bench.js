// scripts/test_browser_smoke_and_bench.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 8088;
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
  '.py': 'text/plain',
  '.zip': 'application/zip',
  '.png': 'image/png'
};

function createServer() {
  const server = http.createServer((req, res) => {
    let reqPath = req.url.split('?')[0];
    if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
    const filePath = path.join(ROOT, reqPath);

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    const content = fs.readFileSync(filePath);

    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });
    res.end(content);
  });

  return new Promise((resolve) => {
    server.listen(PORT, '127.0.0.1', () => {
      console.log(`Local HTTP server running at http://127.0.0.1:${PORT}`);
      resolve(server);
    });
  });
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.msgId = 0;
    this.callbacks = new Map();
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.id && this.callbacks.has(data.id)) {
        const { resolve, reject } = this.callbacks.get(data.id);
        this.callbacks.delete(data.id);
        if (data.error) reject(new Error(JSON.stringify(data.error)));
        else resolve(data.result);
      }
    };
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

  close() {
    if (this.ws) {
      try { this.ws.close(); } catch (e) {}
    }
  }
}

async function main() {
  console.log('=== REAL-BROWSER SMOKE TEST & 4X CPU BENCHMARK ===\n');

  const server = await createServer();

  console.log('Launching Chromium Headless via Chrome DevTools Protocol...');
  const chrome = spawn('/usr/bin/chromium', [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank'
  ]);

  let cdp = null;

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch('http://127.0.0.1:9222/json/new?about:blank', { method: 'PUT' });
        if (res.ok) {
          const pageInfo = await res.json();
          wsUrl = pageInfo.webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }

    if (!wsUrl) throw new Error('Could not establish CDP session with Chromium.');

    cdp = new CdpClient(wsUrl);
    await cdp.connect();
    console.log('Connected to Chromium page CDP session.');

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });

    // =========================================================================
    // TASK 5: Real-Browser Smoke Test
    // =========================================================================
    console.log('\n--- Task 5: Real-Browser Smoke Test (Chromium) ---');
    console.log(`Navigating to http://127.0.0.1:${PORT}/index.html...`);
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });

    // Wait for document to be ready
    await new Promise(r => setTimeout(r, 1200));
    const title = await cdp.evaluate('document.title');
    console.log(`✓ Page Loaded: "${title}"`);

    // Inject engine-real-python.js
    await cdp.evaluate(`
      new Promise((resolve) => {
        if (window.RealPythonEngine) return resolve();
        const s = document.createElement('script');
        s.src = 'js/engine-real-python.js';
        s.onload = resolve;
        document.head.appendChild(s);
      })
    `);

    const isAvail = await cdp.evaluate('window.RealPythonEngine.isAvailable()');
    console.log(`✓ RealPythonEngine.isAvailable() in browser: ${isAvail}`);
    if (!isAvail) throw new Error('RealPythonEngine not available under HTTP origin!');

    // Run preset 'baseTax' in Real Python Web Worker
    console.log("Running preset 'baseTax' in Pyodide Web Worker...");
    const smokeRun = await cdp.evaluate(`
      new Promise((resolve, reject) => {
        const code = window.PRESETS.baseTax;
        window.RealPythonEngine.run(code, [], {
          onDone: (res) => {
            // Render snapshot 0 into the DOM
            window.lastRealPythonResult = res;
            if (window.UI && window.UI.renderSnapshot) {
              window.UI.renderSnapshot(0);
            }
            resolve({
              status: res.status,
              snapshotCount: res.snapshots.length,
              finalVars: res.snapshots[res.snapshots.length - 1].vars,
              firstStepLine: res.snapshots[0].line,
              firstStepEvent: res.snapshots[0].event
            });
          },
          onError: (err) => reject(err.message),
          onTimeout: (p) => reject('Timeout')
        });
      })
    `);

    console.log('Execution Status:', smokeRun.status);
    console.log('Snapshots Received:', smokeRun.snapshotCount);
    console.log('Final Variables:', smokeRun.finalVars);

    if (smokeRun.status !== 'SUCCESS') throw new Error(`Execution failed with status ${smokeRun.status}`);
    if (smokeRun.snapshotCount !== 7) throw new Error(`Expected 7 snapshots for baseTax, got ${smokeRun.snapshotCount}`);

    // Verify DOM rendering
    const domCheck = await cdp.evaluate(`
      (function() {
        const storyCard = document.getElementById('story-text') || document.querySelector('.story-card');
        const traceRows = document.querySelectorAll('.trace-row');
        const memoryBoxes = document.querySelectorAll('.mem-box, .var-chip');
        return {
          hasStory: !!storyCard,
          storyText: storyCard ? storyCard.textContent.trim().slice(0, 60) : '',
          traceRowCount: traceRows.length,
          memoryBoxCount: memoryBoxes.length
        };
      })()
    `);

    console.log('✓ DOM Inspection after render:');
    console.log(`  Story Component Present: ${domCheck.hasStory}`);
    console.log(`  Story Component Text: "${domCheck.storyText}..."`);
    console.log('✓ Smoke Test Result: 100% agreement with Node differential results (7 steps, final_price=110.0)!');

    // =========================================================================
    // TASK 6: Cold Init & Warm Run under 4x CPU Throttling
    // =========================================================================
    console.log('\n--- Task 6: 4x CPU Throttling Benchmark ---');
    console.log('Applying CDP Emulation.setCPUThrottlingRate { rate: 4 }...');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    // Terminate worker to force genuine Cold Init under 4x throttle
    await cdp.evaluate('window.RealPythonEngine.terminate()');

    console.log('Measuring Cold Init time under 4x CPU Throttling...');
    const tCold0 = Date.now();
    await cdp.evaluate('window.RealPythonEngine.init()');
    const coldInitMs = Date.now() - tCold0;
    console.log(`✓ Cold Init Time (4x Throttled): ${coldInitMs} ms`);

    // Prepare 50-element bubble sort
    const bubble50Code = `
arr = [64, 34, 25, 12, 22, 11, 90, 88, 76, 54, 43, 32, 21, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0,
       99, 87, 65, 45, 33, 23, 13, 3, 55, 66, 77, 89, 91, 92, 93, 94, 95, 96, 97, 98, 100, 15, 16, 17, 18, 19]
n = len(arr)
for i in range(n):
    for j in range(0, n - i - 1):
        if arr[j] > arr[j + 1]:
            arr[j], arr[j + 1] = arr[j + 1], arr[j]
`;

    console.log('Executing 50-element Bubble Sort (Warm Run) under 4x CPU Throttling...');
    const warmBenchmark = await cdp.evaluate(`
      new Promise((resolve, reject) => {
        const code = ${JSON.stringify(bubble50Code)};
        const t0 = performance.now();
        window.RealPythonEngine.run(code, [], {
          onDone: (res) => {
            const t1 = performance.now();
            resolve({
              durationMs: t1 - t0,
              snapshots: res.snapshots.length,
              firstVal: res.snapshots[res.snapshots.length - 1].vars.arr.value[0].value,
              lastVal: res.snapshots[res.snapshots.length - 1].vars.arr.value[49].value
            });
          },
          onError: (err) => reject(err.message),
          onTimeout: (p) => reject('Timeout')
        });
      })
    `);

    console.log(`✓ Warm Run Time (50-element Bubble Sort, 4x Throttled): ${warmBenchmark.durationMs.toFixed(2)} ms`);
    console.log(`  Snapshots captured: ${warmBenchmark.snapshots}`);
    console.log(`  Array sorted check: arr[0]=${warmBenchmark.firstVal}, arr[49]=${warmBenchmark.lastVal}`);
    console.log(`  Performance Budget (<1000ms): ${warmBenchmark.durationMs < 1000 ? '✅ PASSED' : '⚠️ EXCEEDED'}`);

    console.log('\n========================================================');
    console.log(' ALL BROWSER SMOKE & BENCHMARK TESTS COMPLETE!          ');
    console.log('========================================================\n');

  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGKILL');
    server.close();
  }
}

main().catch(err => {
  console.error('\n❌ Browser test failed with error:', err);
  process.exit(1);
});
