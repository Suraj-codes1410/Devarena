// scripts/test_browser_smoke_and_bench.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 8088;
const ROOT = path.resolve(__dirname, '..');
const SCREENSHOT_DIR = path.join(ROOT, 'screenshots');
const ARTIFACT_DIR = '/home/suraj/.gemini/antigravity-cli/brain/9936eb4d-ecdc-4e52-91bf-a5979b8a8f20';

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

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

let throttleSpeed = 0; // Bytes per second (0 = unthrottled loopback)
let fileTransfers = {}; // Maps fileName -> { count, bytes }

function resetTransferTracking() {
  fileTransfers = {};
}

function setServerThrottle(bytesPerSec) {
  throttleSpeed = bytesPerSec;
}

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
    const fileName = path.basename(filePath);

    if (!fileTransfers[fileName]) {
      fileTransfers[fileName] = { count: 0, bytes: 0 };
    }
    fileTransfers[fileName].count++;
    fileTransfers[fileName].bytes += content.length;

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': content.length,
      'Access-Control-Allow-Origin': '*'
    });

    if (throttleSpeed <= 0) {
      res.end(content);
      return;
    }

    // Chunked rate limiting
    const chunkSize = 32768; // 32 KB chunk
    let offset = 0;
    const intervalMs = Math.max(5, Math.round((chunkSize / throttleSpeed) * 1000));

    function sendNextChunk() {
      if (offset >= content.length) {
        res.end();
        return;
      }
      const end = Math.min(offset + chunkSize, content.length);
      const chunk = content.slice(offset, end);
      offset = end;
      res.write(chunk);
      if (offset < content.length) {
        setTimeout(sendNextChunk, intervalMs);
      } else {
        res.end();
      }
    }
    sendNextChunk();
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

  async captureScreenshot(filename) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    const localPath = path.join(SCREENSHOT_DIR, filename);
    fs.writeFileSync(localPath, buffer);
    if (fs.existsSync(ARTIFACT_DIR)) {
      const artifactPath = path.join(ARTIFACT_DIR, filename);
      fs.writeFileSync(artifactPath, buffer);
    }
    console.log(`  📸 Screenshot saved: ${filename} (${(buffer.length / 1024).toFixed(1)} KB)`);
    return localPath;
  }

  close() {
    if (this.ws) {
      try { this.ws.close(); } catch (e) {}
    }
  }
}

async function main() {
  console.log('================================================================');
  console.log('REAL-BROWSER PYODIDE WORKER, WATCHDOG, BENCHMARK & UI STEP 3');
  console.log('================================================================\n');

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
    await cdp.send('Network.enable');

    // Set desktop viewport 1400x900 for clean screenshots
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1400,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log(`Navigating to http://127.0.0.1:${PORT}/index.html...`);
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
    await new Promise(r => setTimeout(r, 1500));

    // Ensure RealPythonEngine is loaded and initialized in page
    await cdp.evaluate(`
      new Promise((resolve, reject) => {
        if (!window.RealPythonEngine) {
          const s = document.createElement('script');
          s.src = 'js/engine-real-python.js';
          s.onload = () => window.RealPythonEngine.init().then(resolve).catch(reject);
          s.onerror = reject;
          document.head.appendChild(s);
        } else {
          window.RealPythonEngine.init().then(resolve).catch(reject);
        }
      })
    `);
    console.log('✓ Pyodide Worker initialized and ready in Chromium page.\n');

    // =========================================================================
    // TASK 1: WATCHDOG TESTS AGAINST REAL PYODIDE WORKER
    // =========================================================================
    console.log('------------------------------------------------------------');
    console.log('Task 1: Watchdog Tests against REAL Pyodide Worker in Browser');
    console.log('------------------------------------------------------------\n');

    // Test (a): In-Tracer Step Cap ('while True: pass')
    console.log("Running Test (a): In-Tracer Step Cap ('while True: pass')...");
    const testA = await cdp.evaluate(`
      new Promise((resolve) => {
        const t0 = performance.now();
        window.RealPythonEngine.run('while True: pass', [], {
          onDone: (res) => {
            const durationMs = performance.now() - t0;
            resolve({
              fired: 'DONE',
              status: res.status,
              durationMs,
              snapshotsCount: res.snapshots.length,
              stopMechanism: res.status === 'STEP_LIMIT' ? 'In-Tracer Step Cap (DevarenaStepLimit)' : res.status
            });
          },
          onTimeout: (p) => {
            const durationMs = performance.now() - t0;
            resolve({
              fired: 'TIMEOUT',
              durationMs,
              snapshotsCount: p.snapshots.length,
              stopMechanism: 'Main-Thread Watchdog (3.0s Timeout)'
            });
          }
        });
      })
    `);
    console.log(`✓ Test (a) Result:`);
    console.log(`  Callback Fired: ${testA.fired}`);
    console.log(`  Reported Status: ${testA.status}`);
    console.log(`  Stop Fired: ${testA.stopMechanism}`);
    console.log(`  Execution Time: ${testA.durationMs.toFixed(1)} ms (stopped before 3.0s watchdog)`);
    console.log(`  Snapshots Captured: ${testA.snapshotsCount}`);
    if (testA.status !== 'STEP_LIMIT' || testA.durationMs >= 3000) {
      throw new Error(`Test (a) failed: expected STEP_LIMIT before 3s, got ${JSON.stringify(testA)}`);
    }

    // Test (a2): Bare except: swallowing step limit inside loop
    console.log("\nRunning Test (a2): Bare except: swallowing step limit inside loop...");
    const codeA2 = "while True:\n    try:\n        for _ in range(10000):\n            pass\n    except:\n        pass\n";
    const testA2 = await cdp.evaluate(`
      new Promise((resolve) => {
        const t0 = performance.now();
        window.RealPythonEngine.run(${JSON.stringify(codeA2)}, [], {
          onDone: (res) => {
            const durationMs = performance.now() - t0;
            resolve({ fired: 'DONE', status: res.status, durationMs, snapshotsCount: res.snapshots.length });
          },
          onTimeout: (p) => {
            const durationMs = performance.now() - t0;
            resolve({
              fired: 'TIMEOUT',
              durationMs,
              executionDurationMs: p.executionDurationMs || durationMs,
              partial: p.partial,
              snapshotsCount: p.snapshots.length,
              stopMechanism: 'Main-Thread Watchdog (Worker terminated at 3.0s)'
            });
          }
        });
      })
    `);
    console.log(`✓ Test (a2) Result:`);
    console.log(`  Callback Fired: ${testA2.fired}`);
    console.log(`  Stop Fired: ${testA2.stopMechanism}`);
    console.log(`  Student-Visible Stop Time: ${testA2.executionDurationMs.toFixed(1)} ms (~3.0s)`);
    console.log(`  Partial Trace Preserved: ${testA2.partial} (${testA2.snapshotsCount} snapshots kept)`);
    if (testA2.fired !== 'TIMEOUT' || testA2.snapshotsCount === 0 || testA2.executionDurationMs < 2900 || testA2.executionDurationMs > 3200) {
      throw new Error(`Test (a2) failed: expected TIMEOUT at ~3000ms with partial trace, got ${JSON.stringify(testA2)}`);
    }

    // Ensure worker is recreated and warm before Test (a3) so initialization time is separated from execution
    console.log("\nEnsuring fresh warm worker ready before Test (a3)...");
    await cdp.evaluate('window.RealPythonEngine.initWorker()');

    // Test (a3): Five normal statements then hang (x = 10**100000000)
    console.log("Running Test (a3): Five normal statements then hang (x = 10**100000000)...");
    const codeA3 = [
      "a = 10",
      "b = 20",
      "c = a + b",
      "d = [1, 2, 3]",
      "e = len(d)",
      "x = 10 ** 100000000"
    ].join('\n') + '\n';

    const testA3 = await cdp.evaluate(`
      new Promise((resolve) => {
        const t0 = performance.now();
        window.RealPythonEngine.run(${JSON.stringify(codeA3)}, [], {
          onDone: (res) => {
            const durationMs = performance.now() - t0;
            resolve({ fired: 'DONE', durationMs, snapshots: res.snapshots });
          },
          onTimeout: (p) => {
            const durationMs = performance.now() - t0;
            const sn = p.snapshots;
            resolve({
              fired: 'TIMEOUT',
              durationMs,
              executionDurationMs: p.executionDurationMs || durationMs,
              partial: p.partial,
              count: sn.length,
              step1Vars: sn[0] ? sn[0].vars : null,
              step5Vars: sn[4] ? sn[4].vars : null,
              lastStepLine: sn.length > 0 ? sn[sn.length - 1].line : null,
              lastStepIncomplete: sn.length > 0 ? sn[sn.length - 1].incomplete : null,
              stopMechanism: 'Main-Thread Watchdog (Worker terminated at 3.0s on C big-int hang)'
            });
          }
        });
      })
    `);
    console.log(`✓ Test (a3) Result:`);
    console.log(`  Callback Fired: ${testA3.fired}`);
    console.log(`  Stop Fired: ${testA3.stopMechanism}`);
    console.log(`  Student-Visible Stop Time: ${testA3.executionDurationMs.toFixed(1)} ms (~3.0s)`);
    console.log(`  Total Test Time (Warm Worker): ${testA3.durationMs.toFixed(1)} ms`);
    console.log(`  Snapshots Captured Before Hang: ${testA3.count}`);
    console.log(`  Statements 1-5 Preserved: ${testA3.step5Vars ? 'YES' : 'NO'}`);
    console.log(`  Hanging Step (line 6) Marked Incomplete: ${testA3.lastStepIncomplete === true}`);
    if (testA3.fired !== 'TIMEOUT' || testA3.count < 5 || testA3.lastStepIncomplete !== true || testA3.executionDurationMs < 2900 || testA3.executionDurationMs > 3200) {
      throw new Error(`Test (a3) failed: expected TIMEOUT at ~3000ms with 5 normal steps + incomplete step 6, got ${JSON.stringify(testA3)}`);
    }

    // Test (c): Normal run immediately after killed run produces clean trace
    console.log("\nRunning Test (c): Clean run immediately after terminated worker...");
    const testC = await cdp.evaluate(`
      new Promise((resolve, reject) => {
        const code = 'x = 100\\ny = 200\\nz = x + y\\n';
        window.RealPythonEngine.run(code, [], {
          onDone: (res) => {
            resolve({
              status: res.status,
              count: res.snapshots.length,
              finalZ: res.snapshots[res.snapshots.length - 1].vars.z.value
            });
          },
          onError: (err) => reject(err.message),
          onTimeout: () => reject('Timeout')
        });
      })
    `);
    console.log(`✓ Test (c) Result:`);
    console.log(`  Status: ${testC.status}`);
    console.log(`  Snapshots: ${testC.count}`);
    console.log(`  Computed z: ${testC.finalZ}`);
    if (testC.status !== 'SUCCESS' || testC.finalZ !== 300) {
      throw new Error(`Test (c) failed: expected clean warm run, got ${JSON.stringify(testC)}`);
    }

    // =========================================================================
    // TASK 2: 2,000-STEP BENCHMARK WITH SUCCESS & STREAMING POLICY
    // =========================================================================
    console.log('\n------------------------------------------------------------');
    console.log('Task 2: 2,000-Step Benchmark & Hybrid Streaming Policy');
    console.log('------------------------------------------------------------\n');

    const code2000 = [
      "total = 0",
      "for i in range(999):",
      "    total += i"
    ].join('\n') + '\n';

    console.log('Executing 1,999-step program (finishing under cap with SUCCESS)...');
    const benchSuccess = await cdp.evaluate(`
      new Promise((resolve, reject) => {
        const code = ${JSON.stringify(code2000)};
        const t0 = performance.now();
        window.RealPythonEngine.run(code, [], {
          onDone: (res) => {
            const durationMs = performance.now() - t0;
            const lastSnap = res.snapshots[res.snapshots.length - 1];
            resolve({
              status: res.status,
              durationMs,
              snapshotsCount: res.snapshots.length,
              totalValue: lastSnap.vars.total.value
            });
          },
          onError: (err) => reject(err.message),
          onTimeout: (p) => reject('Timeout')
        });
      })
    `);

    console.log(`✓ Benchmark Result:`);
    console.log(`  Status: ${benchSuccess.status} (Confirmed SUCCESS, NOT STEP_LIMIT)`);
    console.log(`  Execution Time: ${benchSuccess.durationMs.toFixed(2)} ms`);
    console.log(`  Snapshots Count: ${benchSuccess.snapshotsCount} (2,000 steps)`);
    console.log(`  Final Variable total: ${benchSuccess.totalValue}`);
    if (benchSuccess.status !== 'SUCCESS' || benchSuccess.snapshotsCount !== 2000) {
      throw new Error(`Benchmark failed: expected SUCCESS with 2000 steps, got ${JSON.stringify(benchSuccess)}`);
    }

    // =========================================================================
    // TASK 3: GOLDEN TEST SUITE IN HEADLESS CHROMIUM
    // =========================================================================
    console.log('\n------------------------------------------------------------');
    console.log('Task 3: Golden Test Suite (19 Golden Tests in Browser)');
    console.log('------------------------------------------------------------\n');

    const goldenRes = await cdp.evaluate(`window.GoldenTestRunner.runTests()`);
    console.log(`✓ Golden Tests Passed: ${goldenRes.passed} / ${goldenRes.total}`);
    if (goldenRes.passed !== 19 || goldenRes.total !== 19) {
      throw new Error(`Golden tests failed: ${goldenRes.passed} / ${goldenRes.total}`);
    }

    // Hide test banner so its static test names don't pollute body text checks
    await cdp.evaluate(`const b = document.getElementById('test-banner'); if (b) b.style.display = 'none';`);

    // =========================================================================
    // TASK 4: STEP 3 ADAPTER & UNMODIFIED UI RENDERING (ALL 20 PRESETS)
    // =========================================================================
    console.log('\n------------------------------------------------------------');
    console.log('Task 4: Step 3 UI Rendering Verification (All 20 Presets)');
    console.log('------------------------------------------------------------\n');

    const uiPresetResults = await cdp.evaluate(`
      (async function() {
        const presetKeys = Object.keys(window.PRESETS);
        const results = [];
        for (const key of presetKeys) {
          const code = window.PRESETS[key];
          const runRes = await new Promise((resolve, reject) => {
            window.RealPythonEngine.run(code, [], {
              onDone: resolve,
              onError: (err) => reject(new Error('Engine Error on ' + key + ': ' + err.message)),
              onTimeout: (p) => reject(new Error('Timeout on ' + key))
            });
          });

          const snaps = runRes.snapshots;
          window.UI.setSnapshots(snaps);

          // Render first, middle, and last snapshots
          const indicesToTest = [0, Math.floor(snaps.length / 2), snaps.length - 1];
          for (const idx of indicesToTest) {
            window.UI.renderSnapshot(idx);
          }
          window.UI.renderTraceTable(snaps.length - 1);

          // Assert no 'undefined' in rendered UI containers and body
          const renderedContainers = [
            document.getElementById('story-card'),
            document.getElementById('memory-container'),
            document.getElementById('call-stack-container'),
            document.getElementById('trace-table-body'),
            document.getElementById('console-output'),
            document.getElementById('vm-panel')
          ].filter(Boolean).map(el => el.innerText).join('\\n');

          const hasUndefinedInUI = /\\bundefined\\b/.test(renderedContainers);
          const hasUndefinedInBody = /\\bundefined\\b/.test(document.body.innerText);
          const hasUndefined = hasUndefinedInUI || hasUndefinedInBody;

          results.push({
            preset: key,
            stepCount: snaps.length,
            hasUndefined: hasUndefined
          });
          if (hasUndefined) {
            const idx = document.body.innerText.indexOf('undefined');
            const snippet = document.body.innerText.substring(Math.max(0, idx - 40), Math.min(document.body.innerText.length, idx + 50)).replace(/\\n/g, ' ');
            throw new Error('Detected "undefined" text in UI rendering for preset: ' + key + ' -> SNIPPET: "' + snippet + '"');
          }
        }
        return results;
      })()
    `);

    console.log(`| ${'Preset'.padEnd(18)} | ${'Steps'.padEnd(6)} | ${'UI Render'.padEnd(12)} | ${'Undefined Check'.padEnd(15)} |`);
    console.log(`|${'-'.repeat(20)}|${'-'.repeat(8)}|${'-'.repeat(14)}|${'-'.repeat(17)}|`);
    for (const r of uiPresetResults) {
      console.log(`| ${r.preset.padEnd(18)} | ${String(r.stepCount).padEnd(6)} | ${'OK (No Ex)'.padEnd(12)} | ${'No "undefined"'.padEnd(15)} |`);
    }
    console.log(`\n✓ All 20 presets rendered through unmodified UI with 0 exceptions and 0 "undefined" occurrences!`);

    // =========================================================================
    // TASK 5: CAPTURE 4 HIGH-RES SCREENSHOTS
    // =========================================================================
    console.log('\n------------------------------------------------------------');
    console.log('Task 5: Capturing 4 UI Screenshots via CDP');
    console.log('------------------------------------------------------------\n');

    // Screenshot 1: Recursion (fact(4))
    console.log('Generating Screenshot 1: Recursion (fact(4) with Call Stack Frames)...');
    await cdp.evaluate(`
      (async function() {
        const code = window.PRESETS.recursion;
        const res = await new Promise(r => window.RealPythonEngine.run(code, [], { onDone: r }));
        window.UI.setSnapshots(res.snapshots);
        // Find step with max depth (e.g. depth 4)
        let maxDepthIdx = 0, maxDepth = 0;
        res.snapshots.forEach((s, i) => {
          if (s.callStack && s.callStack.length > maxDepth) {
            maxDepth = s.callStack.length;
            maxDepthIdx = i;
          }
        });
        window.UI.renderSnapshot(maxDepthIdx);
      })()
    `);
    await new Promise(r => setTimeout(r, 200));
    await cdp.captureScreenshot('screenshot_recursion.png');

    // Screenshot 2: Aliasing (nums1 = [1, 2, 3]; nums2 = nums1; nums2.append(4))
    console.log('Generating Screenshot 2: Aliasing (List reference aliasing in Memory View)...');
    await cdp.evaluate(`
      (async function() {
        const code = window.PRESETS.aliasing;
        const res = await new Promise(r => window.RealPythonEngine.run(code, [], { onDone: r }));
        window.UI.setSnapshots(res.snapshots);
        // Last step where nums1 and nums2 share the modified list [1, 2, 3, 4]
        window.UI.renderSnapshot(res.snapshots.length - 1);
      })()
    `);
    await new Promise(r => setTimeout(r, 200));
    await cdp.captureScreenshot('screenshot_aliasing.png');

    // Screenshot 3: Error case (ZeroDivisionError)
    console.log('Generating Screenshot 3: Runtime Error (ZeroDivisionError)...');
    await cdp.evaluate(`
      (async function() {
        const code = "def divide(a, b):\\n    return a / b\\n\\nres = divide(10, 0)\\n";
        const res = await new Promise(r => window.RealPythonEngine.run(code, [], { onDone: r }));
        window.UI.setSnapshots(res.snapshots);
        window.UI.renderSnapshot(res.snapshots.length - 1);
      })()
    `);
    await new Promise(r => setTimeout(r, 200));
    await cdp.captureScreenshot('screenshot_error.png');

    // Screenshot 4: Incomplete step (Watchdog timeout with amber badge)
    console.log('Generating Screenshot 4: Incomplete step ([⏱️ Interrupted] Amber Badge)...');
    await cdp.evaluate(`
      (async function() {
        const code = "a = 10\\nb = 20\\nc = a + b\\nd = [1, 2, 3]\\ne = len(d)\\nx = 10 ** 100000000\\n";
        const res = await new Promise(r => window.RealPythonEngine.run(code, [], { onTimeout: r, timeoutMs: 500 }));
        window.UI.setSnapshots(res.snapshots);
        window.UI.renderSnapshot(res.snapshots.length - 1);
      })()
    `);
    await new Promise(r => setTimeout(r, 200));
    await cdp.captureScreenshot('screenshot_incomplete.png');

    // =========================================================================
    // TASK 6: COLD-LOAD MEASUREMENT UNDER 10 MBPS SERVER THROTTLING
    // =========================================================================
    console.log('\n------------------------------------------------------------');
    console.log('Task 6: Cold-Load Measurement with 10 Mbps Throttling Proxy');
    console.log('------------------------------------------------------------\n');

    console.log('Clearing browser cache via CDP Network.clearBrowserCache...');
    await cdp.send('Network.clearBrowserCache');

    console.log('Terminating active worker...');
    await cdp.evaluate('window.RealPythonEngine.terminate()');

    console.log('Enabling HTTP Server Throttling at 10 Mbps (1,250,000 bytes/sec)...');
    resetTransferTracking();
    setServerThrottle(1250000); // 10 Mbps = 1.25 MB/s

    console.log('Starting Pyodide Cold Load over 10 Mbps throttled stream...');
    const tCold0 = performance.now();
    await cdp.evaluate('window.RealPythonEngine.init()');
    const coldDurationMs = performance.now() - tCold0;

    // Turn off throttling
    setServerThrottle(0);

    console.log(`\n✓ Cold Load Completed in ${coldDurationMs.toFixed(1)} ms (${(coldDurationMs / 1000).toFixed(2)} seconds)`);

    console.log('\nTransferred Assets Breakdown:');
    console.log(`| ${'File Name'.padEnd(28)} | ${'Transferred Bytes'.padEnd(18)} | ${'Size (MB/KB)'.padEnd(14)} |`);
    console.log(`|${'-'.repeat(30)}|${'-'.repeat(20)}|${'-'.repeat(16)}|`);
    let totalBytes = 0;
    for (const [fname, stats] of Object.entries(fileTransfers)) {
      totalBytes += stats.bytes;
      const sizeStr = stats.bytes > 1048576 
        ? `${(stats.bytes / 1048576).toFixed(2)} MB`
        : `${(stats.bytes / 1024).toFixed(1)} KB`;
      console.log(`| ${fname.padEnd(28)} | ${(stats.bytes.toLocaleString() + ' B').padEnd(18)} | ${sizeStr.padEnd(14)} |`);
    }
    console.log(`|${'-'.repeat(30)}|${'-'.repeat(20)}|${'-'.repeat(16)}|`);
    console.log(`| ${'TOTAL TRANSFERRED'.padEnd(28)} | ${(totalBytes.toLocaleString() + ' B').padEnd(18)} | ${((totalBytes / 1048576).toFixed(2) + ' MB').padEnd(14)} |`);

    const theoreticalNetworkMs = (totalBytes / 1250000) * 1000;
    const wasmInitMs = Math.max(0, coldDurationMs - theoreticalNetworkMs);
    console.log(`\nAnalysis:`);
    console.log(`- Theoretical Network Transfer Time (10 Mbps = 1.25 MB/s): ${(theoreticalNetworkMs / 1000).toFixed(2)} s`);
    console.log(`- WebAssembly Compilation & Runtime Init: ${(wasmInitMs / 1000).toFixed(2)} s`);
    console.log(`- Total Cold Load Time: ${(coldDurationMs / 1000).toFixed(2)} s`);

    console.log('\n============================================================');
    console.log(' ALL VERIFICATIONS & SCREENSHOTS COMPLETED SUCCESSFULLY!    ');
    console.log('============================================================\n');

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
