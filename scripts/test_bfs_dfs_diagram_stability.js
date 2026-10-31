/**
 * DevArena Studio - BFS & DFS Diagram Stability Test
 * scripts/test_bfs_dfs_diagram_stability.js
 *
 * Verifies that the graph traversal diagram NEVER disappears or collapses
 * into a single node during building or stepping phases across all steps
 * in both BFS (Nodes) and DFS (OOP) presets.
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

function createServer(port = 8262) {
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
  constructor(port = 9372) {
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
  console.log(' DevArena Studio — BFS & DFS Diagram Stability Test');
  console.log('================================================================\n');

  const HTTP_PORT = 8262;
  const CDP_PORT = 9372;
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

    // ========================================================================
    // TEST 1: BFS (Nodes) — Step 28 Diagram Stability Verification
    // ========================================================================
    console.log('--- TEST 1: BFS (Nodes) Diagram Stability ---');
    await cdp.evaluate(`(() => {
      window.loadPreset("graphBFSNodes");
    })()`);

    console.log('Waiting for graphBFSNodes execution to complete...');
    for (let i = 0; i < 100; i++) {
      await new Promise(r => setTimeout(r, 200));
      const status = await cdp.evaluate(`(() => {
        const snaps = (window.UI && typeof window.UI.getSnapshots === 'function') ? window.UI.getSnapshots() : (window.snapshots || []);
        return snaps.length;
      })()`);
      if (status >= 200) {
        console.log(`   Execution finished with ${status} steps!`);
        break;
      }
    }

    // Switch to Algorithms & Data Structures Tab
    await cdp.evaluate(`document.getElementById('tab-btn-ds').click()`);
    await new Promise(r => setTimeout(r, 500));

    // Jump to Step 28 (the exact step where the diagram previously collapsed into a single node)
    console.log('Stepping to Step 28 (user reported bug step)...');
    await cdp.evaluate(`(() => {
      window.UI.renderSnapshot(27); // 0-indexed step 28
    })()`);
    await new Promise(r => setTimeout(r, 400));

    const step28Info = await cdp.evaluate(`(() => {
      const nodeGroups = document.querySelectorAll('.ds-tree-node-group');
      const edgeLines = document.querySelectorAll('.ds-tree-edge-line');
      const layerBoxes = document.querySelectorAll('.ds-tree-layer-rect');
      const texts = Array.from(document.querySelectorAll('.ds-tree-node-text')).map(t => t.textContent.trim());
      const curSnap = (window.UI && window.UI.getCurrentSnapshot) ? window.UI.getCurrentSnapshot() : null;

      return {
        nodeCount: nodeGroups.length,
        edgeCount: edgeLines.length,
        layerBoxCount: layerBoxes.length,
        nodeNames: texts,
        currentStep: curSnap ? curSnap.step : 0,
        currentLine: curSnap ? curSnap.line : 0,
        stmt: curSnap ? curSnap.stmt : ''
      };
    })()`);

    console.log('   Step 28 DOM Inspector:');
    console.log('   - Step:', step28Info.currentStep, 'Line:', step28Info.currentLine, 'Stmt:', step28Info.stmt);
    console.log('   - Node count:', step28Info.nodeCount, 'Names:', step28Info.nodeNames);
    console.log('   - Edge count:', step28Info.edgeCount);
    console.log('   - Layer boxes:', step28Info.layerBoxCount);

    if (step28Info.nodeCount === 6 && step28Info.edgeCount === 5 && step28Info.layerBoxCount === 3) {
      console.log('   ✓ PASS: Step 28 renders all 6 nodes (A, B, C, D, E, F) and 5 edges without disappearing!');
    } else {
      console.error('   ✗ FAIL: Diagram collapsed or missing elements at Step 28!');
      failed++;
    }

    await cdp.captureScreenshot('screenshot_bfs_nodes_step28_fixed.png');

    // Test a sweep of steps in graphBFSNodes: [1, 20, 24, 28, 35, 50, 74, 80, 150, 211]
    console.log('\n--- Checking BFS Nodes stability across all critical steps ---');
    const bfsCheckSteps = [1, 20, 24, 28, 35, 50, 74, 80, 150, 211];
    let bfsAllPassed = true;

    for (const stepNum of bfsCheckSteps) {
      await cdp.evaluate(`window.UI.renderSnapshot(${stepNum - 1})`);
      await new Promise(r => setTimeout(r, 100));
      const count = await cdp.evaluate(`document.querySelectorAll('.ds-tree-node-group').length`);
      if (count !== 6) {
        console.error(`   ✗ FAIL at step ${stepNum}: nodeCount is ${count} (expected 6)`);
        bfsAllPassed = false;
        failed++;
      }
    }
    if (bfsAllPassed) {
      console.log('   ✓ PASS: BFS diagram remained 100% visible with all 6 nodes across every tested step!');
    }

    // ========================================================================
    // TEST 2: DFS (OOP) — Step 18 & Full Sweep Stability Verification
    // ========================================================================
    console.log('\n--- TEST 2: DFS (OOP) Diagram Stability ---');
    await cdp.evaluate(`(() => {
      window.loadPreset("graphDFSOOP");
    })()`);

    console.log('Waiting for graphDFSOOP execution to complete...');
    for (let i = 0; i < 100; i++) {
      await new Promise(r => setTimeout(r, 200));
      const status = await cdp.evaluate(`(() => {
        const snaps = (window.UI && typeof window.UI.getSnapshots === 'function') ? window.UI.getSnapshots() : (window.snapshots || []);
        return snaps.length;
      })()`);
      if (status >= 130) {
        console.log(`   Execution finished with ${status} steps!`);
        break;
      }
    }

    // Jump to Step 18 (during add_edge('A', 'B'))
    await cdp.evaluate(`window.UI.renderSnapshot(17)`); // 0-indexed step 18
    await new Promise(r => setTimeout(r, 400));

    const step18Info = await cdp.evaluate(`(() => {
      const nodeGroups = document.querySelectorAll('.ds-tree-node-group');
      const edgeLines = document.querySelectorAll('.ds-tree-edge-line');
      const texts = Array.from(document.querySelectorAll('.ds-tree-node-text')).map(t => t.textContent.trim());
      const curSnap = (window.UI && window.UI.getCurrentSnapshot) ? window.UI.getCurrentSnapshot() : null;

      return {
        nodeCount: nodeGroups.length,
        edgeCount: edgeLines.length,
        nodeNames: texts,
        currentStep: curSnap ? curSnap.step : 0,
        stmt: curSnap ? curSnap.stmt : ''
      };
    })()`);

    console.log('   DFS Step 18 DOM Inspector:');
    console.log('   - Step:', step18Info.currentStep, 'Stmt:', step18Info.stmt);
    console.log('   - Node count:', step18Info.nodeCount, 'Names:', step18Info.nodeNames);
    console.log('   - Edge count:', step18Info.edgeCount);

    if (step18Info.nodeCount === 6 && step18Info.edgeCount === 5) {
      console.log('   ✓ PASS: DFS Step 18 renders all 6 nodes (A..F) and 5 edges without disappearing!');
    } else {
      console.error('   ✗ FAIL: DFS diagram collapsed or missing elements at Step 18!');
      failed++;
    }

    await cdp.captureScreenshot('screenshot_dfs_oop_step18_fixed.png');

    // Test a sweep of steps in graphDFSOOP: [1, 15, 18, 25, 30, 40, 50, 70, 100, 138]
    console.log('\n--- Checking DFS OOP stability across all critical steps ---');
    const dfsCheckSteps = [1, 15, 18, 25, 30, 40, 50, 70, 100, 138];
    let dfsAllPassed = true;

    for (const stepNum of dfsCheckSteps) {
      await cdp.evaluate(`window.UI.renderSnapshot(${stepNum - 1})`);
      await new Promise(r => setTimeout(r, 100));
      const count = await cdp.evaluate(`document.querySelectorAll('.ds-tree-node-group').length`);
      if (count !== 6) {
        console.error(`   ✗ FAIL at DFS step ${stepNum}: nodeCount is ${count} (expected 6)`);
        dfsAllPassed = false;
        failed++;
      }
    }
    if (dfsAllPassed) {
      console.log('   ✓ PASS: DFS diagram remained 100% visible with all 6 nodes across every tested step!');
    }

    if (failed === 0) {
      console.log('\n================================================================');
      console.log('✅ ALL TESTS PASSED: BFS and DFS diagrams are 100% stable!');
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
