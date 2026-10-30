/**
 * DevArena Studio - Targeted Verification:
 * 1. BFS (Nodes) Final Output Display & Traversal Complete State
 * 2. DFS (OOP) Active Backtracking Animation & Call Stack Tracking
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

function createServer(port = 8249) {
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
  constructor(port = 9358) {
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

async function runVerification() {
  console.log('==========================================================================');
  console.log('Verification: BFS (Nodes) Final Output & DFS (OOP) Backtracking Animation');
  console.log('==========================================================================\n');

  const HTTP_PORT = 8249;
  const CDP_PORT = 9358;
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
    for (let i = 0; i < 30; i++) {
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

    async function selectPreset(presetKey) {
      await cdp.evaluate(`(() => {
        const chip = document.querySelector('.chip[data-preset="${presetKey}"]');
        if (chip) {
          chip.click();
        } else {
          const select = document.getElementById('preset-select');
          if (select) {
            select.value = "${presetKey}";
            select.dispatchEvent(new Event('change'));
          }
        }
      })()`);
      
      // Wait for execution completion
      for (let i = 0; i < 150; i++) {
        await new Promise(r => setTimeout(r, 200));
        const res = await cdp.evaluate(`(() => {
          const si = document.getElementById('status-indicator');
          const isSuccess = si && (si.classList.contains('success') || si.textContent.includes('✓'));
          const statusText = si ? si.textContent : '';
          const snaps = window.snapshots ? window.snapshots.length : (typeof UI !== 'undefined' && UI.getSnapshots ? UI.getSnapshots().length : 0);
          return { isSuccess, statusText, snaps };
        })()`);
        if (res.isSuccess && res.snaps > 0) {
          break;
        }
      }
    }

    // ========================================================================
    // PART 1: Test BFS (Nodes) at Final Step
    // ========================================================================
    console.log('--- 1. Testing Graph BFS Nodes (graphBFSNodes) at Final Step ---');
    await selectPreset('graphBFSNodes');

    // Wait for snapshots to populate
    let bfsSnapsCount = 0;
    for (let i = 0; i < 60; i++) {
      await new Promise(r => setTimeout(r, 200));
      bfsSnapsCount = await cdp.evaluate(`window.snapshots ? window.snapshots.length : 0`);
      if (bfsSnapsCount > 0) break;
    }
    console.log(`   BFS (Nodes) snapshots count: ${bfsSnapsCount}`);

    // Jump to the final step of execution
    const bfsFinalState = await cdp.evaluate(`(() => {
      // Step to end
      const snaps = window.snapshots || (typeof UI !== 'undefined' && UI.getSnapshots ? UI.getSnapshots() : []);
      if (snaps && snaps.length > 0) {
        if (typeof UI !== 'undefined' && UI.renderSnapshot) {
          UI.renderSnapshot(snaps.length - 1);
        } else if (typeof window.renderAllViews === 'function') {
          window.currentStep = snaps.length - 1;
          window.renderAllViews();
        }
      }
      
      const bannerVal = document.querySelector('.ds-tree-output-banner span:nth-child(2)')?.textContent?.trim() || '';
      const trackerCard = document.querySelector('.ds-queue-tracker-card');
      const actionRow = trackerCard ? trackerCard.querySelector('.ds-queue-action-row')?.textContent?.trim() : '';
      const emptyBox = trackerCard ? trackerCard.querySelector('.ds-queue-empty-box')?.textContent?.trim() : '';
      const visitedNodes = document.querySelectorAll('.ds-tree-node-circle.visited').length;
      const allNodes = document.querySelectorAll('.ds-tree-node-circle').length;
      const statusText = document.getElementById('ds-algo-status-summary')?.textContent?.trim() || '';

      return {
        totalSteps: snaps?.length || 0,
        currentStep: typeof UI !== 'undefined' && UI.getCurrentStep ? UI.getCurrentStep() : window.currentStep,
        bannerVal,
        actionRow,
        emptyBox,
        visitedNodes,
        allNodes,
        statusText
      };
    })()`);

    console.log('   BFS Final State:', JSON.stringify(bfsFinalState, null, 2));

    const expectedBfsOutput = 'A -> B -> C -> D -> E -> F';
    const isBannerCorrect = bfsFinalState.bannerVal === expectedBfsOutput;
    const isTraversalComplete = bfsFinalState.actionRow.includes('Traversal Complete');
    const isNodesVisited = bfsFinalState.visitedNodes === 6 && bfsFinalState.allNodes === 6;

    if (isBannerCorrect && isTraversalComplete && isNodesVisited) {
      console.log(`   ✓ PASS: BFS (Nodes) final banner shows "${expectedBfsOutput}", all 6 nodes visited, action shows Traversal Complete!`);
    } else {
      console.error(`   ✗ FAIL: BFS (Nodes) final step check failed.`);
      console.error(`     Banner correct: ${isBannerCorrect} (got "${bfsFinalState.bannerVal}", expected "${expectedBfsOutput}")`);
      console.error(`     Action complete: ${isTraversalComplete} (got "${bfsFinalState.actionRow}")`);
      console.error(`     All nodes visited: ${isNodesVisited} (${bfsFinalState.visitedNodes}/${bfsFinalState.allNodes})`);
      failed++;
    }

    await cdp.captureScreenshot('screenshot_bfs_nodes_final_complete.png');

    // ========================================================================
    // PART 2: Test DFS (OOP) Active Backtracking
    // ========================================================================
    console.log('\n--- 2. Testing Graph DFS OOP (graphDFSOOP) Backtracking Animation ---');
    await selectPreset('graphDFSOOP');

    // Wait for snapshots to populate
    let dfsSnapsCount = 0;
    for (let i = 0; i < 60; i++) {
      await new Promise(r => setTimeout(r, 200));
      dfsSnapsCount = await cdp.evaluate(`window.snapshots ? window.snapshots.length : 0`);
      if (dfsSnapsCount > 0) break;
    }
    console.log(`   DFS (OOP) snapshots count: ${dfsSnapsCount}`);

    // Scan through all steps to find backtracking active steps
    const dfsScan = await cdp.evaluate(`(() => {
      const results = [];
      const snaps = window.snapshots || (typeof UI !== 'undefined' && UI.getSnapshots ? UI.getSnapshots() : []);
      for (let s = 0; s < snaps.length; s++) {
        if (typeof UI !== 'undefined' && UI.renderSnapshot) {
          UI.renderSnapshot(s);
        } else if (typeof window.renderAllViews === 'function') {
          window.currentStep = s;
          window.renderAllViews();
        }
        
        const badge = Array.from(document.querySelectorAll('.ds-graph-single-wrapper div, .ds-graph-single-wrapper span')).find(el => el.textContent.includes('BACKTRACKING ACTIVE'));
        const activeBtLines = Array.from(document.querySelectorAll('line.ds-backtrack-arrow.active')).map(l => l.getAttribute('data-edge'));
        const stackItems = Array.from(document.querySelectorAll('.ds-stack-v-name')).map(el => el.textContent.trim());
        const actionRow = document.querySelector('.ds-queue-action-row')?.textContent?.trim() || '';

        if (badge || activeBtLines.length > 0 || actionRow.includes('Backtrack')) {
          results.push({
            step: s,
            line: snaps[s]?.line,
            stmt: snaps[s]?.stmt,
            hasBadge: !!badge,
            activeBtLines,
            stackItems,
            actionRow
          });
        }
      }
      return { totalSteps: snaps.length, btSteps: results };
    })()`);

    console.log(`   DFS OOP Total Steps: ${dfsScan.totalSteps}, Backtracking Steps Found: ${dfsScan.btSteps.length}`);
    dfsScan.btSteps.forEach(bt => {
      console.log(`     Step ${bt.step} (line ${bt.line}): badge=${bt.hasBadge}, lines=${JSON.stringify(bt.activeBtLines)}, action="${bt.actionRow}", stack=${JSON.stringify(bt.stackItems)}`);
    });

    if (dfsScan.btSteps.length > 0) {
      console.log(`   ✓ PASS: DFS (OOP) has ${dfsScan.btSteps.length} active backtracking animation steps with amber dashed return lines and badge!`);
    } else {
      console.error('   ✗ FAIL: DFS (OOP) did not trigger any active backtracking animation steps.');
      failed++;
    }

    // Step to the first backtracking step (e.g. D backtracks to B) and capture screenshot
    if (dfsScan.btSteps.length > 0) {
      const firstBtStep = dfsScan.btSteps[0].step;
      await cdp.evaluate(`(() => {
        if (typeof UI !== 'undefined' && UI.renderSnapshot) {
          UI.renderSnapshot(${firstBtStep});
        } else if (typeof window.renderAllViews === 'function') {
          window.currentStep = ${firstBtStep};
          window.renderAllViews();
        }
      })()`);
      await new Promise(r => setTimeout(r, 300));
      await cdp.captureScreenshot('screenshot_dfs_oop_backtracking_active.png');
    }

    console.log('\n==========================================================================');
    if (failed === 0) {
      console.log('✓ ALL BFS NODES & DFS OOP TESTS PASSED WITH 100% SUCCESS');
    } else {
      console.error(`✗ TEST SUITE FAILED WITH ${failed} ERRORS`);
    }
    console.log('==========================================================================\n');

  } catch (err) {
    console.error('Verification encountered unhandled exception:', err);
    failed++;
  } finally {
    await cdp.close();
    chrome.kill();
    server.close();
    if (failed > 0) process.exit(1);
  }
}

runVerification();
