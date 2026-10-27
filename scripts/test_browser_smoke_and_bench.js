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

// =========================================================================
// GLOBAL BANDWIDTH LIMITER (STRICT TOTAL SPEED ACROSS ALL CONNECTIONS)
// =========================================================================
let globalBandwidthLimitBps = 0; // 0 = unthrottled, 1250000 = 10 Mbps total
let activeConnections = new Set();
let tokenBucket = 0;
let lastRefillTime = Date.now();
let refillTimer = null;
let fileTransfers = {};

function resetTransferTracking() {
  fileTransfers = {};
}

function setGlobalThrottle(bytesPerSec) {
  globalBandwidthLimitBps = bytesPerSec;
  tokenBucket = 0;
  lastRefillTime = Date.now();
  if (bytesPerSec > 0 && !refillTimer) {
    refillTimer = setInterval(pumpTokens, 10);
  } else if (bytesPerSec <= 0 && refillTimer) {
    clearInterval(refillTimer);
    refillTimer = null;
  }
}

function pumpTokens() {
  if (globalBandwidthLimitBps <= 0) return;
  const now = Date.now();
  const elapsedSec = (now - lastRefillTime) / 1000;
  lastRefillTime = now;

  // Add tokens capped at 0.5s worth of burst
  tokenBucket = Math.min(globalBandwidthLimitBps * 0.5, tokenBucket + elapsedSec * globalBandwidthLimitBps);

  if (activeConnections.size > 0 && tokenBucket >= 512) {
    const bytesPerConn = Math.max(256, Math.floor(tokenBucket / activeConnections.size));
    for (const conn of activeConnections) {
      if (tokenBucket <= 0) break;
      const sent = conn.drain(Math.min(bytesPerConn, Math.floor(tokenBucket)));
      tokenBucket -= sent;
    }
  }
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

    if (globalBandwidthLimitBps <= 0) {
      res.end(content);
      return;
    }

    // Rate-limited streaming controller across global token bucket
    let offset = 0;
    const streamController = {
      drain(maxBytes) {
        if (offset >= content.length) {
          activeConnections.delete(streamController);
          res.end();
          return 0;
        }
        const end = Math.min(offset + maxBytes, content.length);
        const chunk = content.slice(offset, end);
        offset = end;
        res.write(chunk);
        if (offset >= content.length) {
          activeConnections.delete(streamController);
          res.end();
        }
        return chunk.length;
      }
    };

    activeConnections.add(streamController);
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

    // Set desktop viewport 1400x900 for clean high-res screenshots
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

    // Ensure worker is recreated and warm before Test (a3)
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

    // =========================================================================
    // TASK 1.4: KILL-THEN-IMMEDIATE-RUN WITHOUT AWAITING INIT (ITEM 6)
    // =========================================================================
    console.log('\nRunning Test: Kill-then-immediate-run without awaiting init (background warming)...');
    const immediateRun = await cdp.evaluate(`
      new Promise((resolve, reject) => {
        // Trigger watchdog kill using code that swallows step limits without flooding main-thread IPC
        window.RealPythonEngine.run("while True:\\n    try:\\n        for _ in range(1000):\\n            pass\\n    except:\\n        pass\\n", [], {
          onTimeout: () => {
            // Immediately run student code without calling initWorker()
            const t0 = performance.now();
            window.RealPythonEngine.run("x = 42\\ny = x * 2\\n", [], {
              onDone: (res) => {
                const elapsed = performance.now() - t0;
                const last = res.snapshots[res.snapshots.length - 1];
                resolve({
                  status: res.status,
                  count: res.snapshots.length,
                  finalY: last.vars.y.value,
                  elapsedMs: elapsed
                });
              },
              onError: (err) => reject(new Error('Immediate run failed: ' + err.message)),
              onTimeout: () => reject(new Error('Immediate run timed out'))
            });
          },
          timeoutMs: 400 // fast kill
        });
      })
    `);
    console.log(`✓ Immediate Run Result:`);
    console.log(`  Status: ${immediateRun.status}`);
    console.log(`  Final y: ${immediateRun.finalY} (Expected: 84)`);
    console.log(`  Total Elapsed (Recreate + Exec): ${immediateRun.elapsedMs.toFixed(1)} ms`);
    if (immediateRun.status !== 'SUCCESS' || immediateRun.finalY !== 84) {
      throw new Error(`Immediate run failed: ${JSON.stringify(immediateRun)}`);
    }

    // Test (c): Clean run immediately after terminated worker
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
    // TASK 2: GOLDEN TEST SUITE IN HEADLESS CHROMIUM
    // =========================================================================
    console.log('\n------------------------------------------------------------');
    console.log('Task 2: Golden Test Suite (19 Golden Tests in Browser)');
    console.log('------------------------------------------------------------\n');

    const goldenRes = await cdp.evaluate(`window.GoldenTestRunner.runTests()`);
    console.log(`✓ Golden Tests Passed: ${goldenRes.passed} / ${goldenRes.total}`);
    if (goldenRes.passed !== 19 || goldenRes.total !== 19) {
      throw new Error(`Golden tests failed: ${goldenRes.passed} / ${goldenRes.total}`);
    }

    // Hide test banner so its static test names don't pollute body text checks
    await cdp.evaluate(`const b = document.getElementById('test-banner'); if (b) b.style.display = 'none';`);

    // =========================================================================
    // TASK 3: REDO SCREENSHOTS THROUGH THE REAL APP PATH (ITEM 1)
    // =========================================================================
    console.log('\n------------------------------------------------------------');
    console.log('Task 3: Capturing 4 UI Screenshots via Real App Path');
    console.log('------------------------------------------------------------\n');

    // Helper in page to load preset and render through real app path
    await cdp.evaluate(`
      window.__loadRealAppPresetAndRender = async function(presetKey, code, targetStepIdx, customLabel) {
        const codeInput = document.getElementById('code-input');
        codeInput.value = code;

        // Update gutter line count
        const lines = code.split('\\n');
        const lineCountBadge = document.getElementById('editor-lines-badge');
        if (lineCountBadge) {
          lineCountBadge.textContent = lines.length + ' lines';
        }

        // Update preset chips and select dropdown
        document.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c.getAttribute('data-preset') === presetKey));
        const presetSelect = document.getElementById('preset-select');
        if (presetSelect && presetKey && presetSelect.querySelector('option[value="' + presetKey + '"]')) {
          presetSelect.value = presetKey;
        }

        const loadedTag = document.getElementById('editor-loaded-tag');
        if (loadedTag) {
          if (customLabel) {
            loadedTag.textContent = 'Loaded: ' + customLabel;
          } else if (presetSelect && presetKey) {
            const opt = presetSelect.querySelector('option[value="' + presetKey + '"]');
            loadedTag.textContent = 'Loaded: ' + (opt ? opt.textContent.trim() : presetKey);
          } else {
            loadedTag.textContent = 'Loaded: Custom Program';
          }
        }

        // Execute via RealPythonEngine
        const runRes = await new Promise((resolve) => {
          window.RealPythonEngine.run(code, [], {
            onDone: resolve,
            onError: resolve,
            onTimeout: resolve,
            timeoutMs: (presetKey === 'interrupted' ? 500 : undefined)
          });
        });

        const snaps = runRes.snapshots || [];
        window.UI.setSnapshots(snaps);

        const stepIdx = targetStepIdx < 0 ? Math.max(0, snaps.length + targetStepIdx) : Math.min(targetStepIdx, snaps.length - 1);
        window.UI.renderSnapshot(stepIdx);
      };
    `);

    // Screenshot 1: Recursion (fact(4))
    console.log('Generating Screenshot 1: Recursion through real app path (fact(4) at peak depth step 9)...');
    await cdp.evaluate(`
      window.__loadRealAppPresetAndRender('recursion', window.PRESETS.recursion, 8);
    `);
    await new Promise(r => setTimeout(r, 400));
    await cdp.captureScreenshot('screenshot_recursion.png');

    // Screenshot 2: Aliasing (List reference aliasing)
    console.log('Generating Screenshot 2: Aliasing through real app path (styled heap box at step 5)...');
    await cdp.evaluate(`
      window.__loadRealAppPresetAndRender('aliasing', window.PRESETS.aliasing, 4);
    `);
    await new Promise(r => setTimeout(r, 400));
    await cdp.captureScreenshot('screenshot_aliasing.png');

    // Screenshot 3: Runtime Error
    console.log('Generating Screenshot 3: Runtime Error through real app path (ZeroDivisionError with cue)...');
    const errCode = "def divide(a, b):\n    return a / b\n\nres = divide(10, 0)\n";
    await cdp.evaluate(`
      window.__loadRealAppPresetAndRender('error', ${JSON.stringify(errCode)}, 2, 'ZeroDivisionError Demo');
    `);
    await new Promise(r => setTimeout(r, 400));
    await cdp.captureScreenshot('screenshot_error.png');

    // Screenshot 4: Interrupted Step (Watchdog timeout)
    console.log('Generating Screenshot 4: Interrupted Step through real app path ([⏱️ Interrupted] Amber Badge)...');
    const hangCode = "a = 10\nb = 20\nc = a + b\nd = [1, 2, 3]\ne = len(d)\nx = 10 ** 100000000\n";
    await cdp.evaluate(`
      window.__loadRealAppPresetAndRender('interrupted', ${JSON.stringify(hangCode)}, -1, 'Watchdog Interrupted Demo');
    `);
    await new Promise(r => setTimeout(r, 400));
    await cdp.captureScreenshot('screenshot_incomplete.png');

    // =========================================================================
    // TASK 4: GLOBAL 10 MBPS TOTAL BANDWIDTH COLD-LOAD MEASUREMENT (ITEM 6)
    // =========================================================================
    console.log('\n------------------------------------------------------------');
    console.log('Task 4: Cold-Load Measurement with GLOBAL 10 Mbps Total Limiter');
    console.log('------------------------------------------------------------\n');

    console.log('Clearing browser cache via CDP Network.clearBrowserCache...');
    await cdp.send('Network.clearBrowserCache');

    console.log('Terminating active worker...');
    await cdp.evaluate('window.RealPythonEngine.terminate()');

    console.log('Enabling Global HTTP Server Bandwidth Cap at 10 Mbps (1,250,000 bytes/sec TOTAL)...');
    resetTransferTracking();
    setGlobalThrottle(1250000); // 10 Mbps = 1.25 MB/s TOTAL across all requests

    console.log('Starting Pyodide Cold Load over 10 Mbps total rate-limited link...');
    const tCold0 = performance.now();
    await cdp.evaluate('window.RealPythonEngine.init()');
    const coldDurationMs = performance.now() - tCold0;

    // Turn off throttling
    setGlobalThrottle(0);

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
    console.log(`- Theoretical Wire Transfer Time (10 Mbps = 1.25 MB/s): ${(theoreticalNetworkMs / 1000).toFixed(2)} s`);
    console.log(`- Measured Total Cold Load Time: ${(coldDurationMs / 1000).toFixed(2)} s`);
    console.log(`- WebAssembly Compilation & Runtime Overhead: ${(wasmInitMs / 1000).toFixed(2)} s`);

    console.log('\n============================================================');
    console.log(' ALL TASKS & REAL APP PATH VERIFICATIONS COMPLETED!         ');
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
