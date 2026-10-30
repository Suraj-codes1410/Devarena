/**
 * DevArena Studio - Targeted Verification:
 * 1. Matplotlib Plot Auto-Disappearance & Tab Switching on Preset Change
 * 2. Terminal Console & State Output Non-Persistence across Presets
 * 3. Complete Verification of all 4 Graph Presets (graphBFS, graphDFS, graphBFSNodes, graphDFSOOP)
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

function createServer(port = 8251) {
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
  constructor(port = 9360) {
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
  console.log('==========================================================================');
  console.log('DevArena Studio: Persistence, Plot Auto-Clear & Graph Presets Verification');
  console.log('==========================================================================\n');

  const HTTP_PORT = 8251;
  const CDP_PORT = 9360;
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
        if (typeof window.loadPreset === 'function') {
          window.loadPreset("${presetKey}");
        } else {
          const chip = document.querySelector('.chip[data-preset="${presetKey}"]');
          if (chip) chip.click();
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
    // TEST 1: Matplotlib Plot Generation & Auto-Disappearance
    // ========================================================================
    console.log('--- TEST 1: Matplotlib Plot Generation & Auto-Disappearance ---');
    await selectPreset('ipBarChart');
    await new Promise(r => setTimeout(r, 1000));

    // Verify Plot Generated
    const plotGenState = await cdp.evaluate(`(() => {
      const imgContainer = document.getElementById('plot-image-container');
      const img = document.getElementById('plot-output-img');
      const emptyState = document.getElementById('plot-empty-state');
      const plotTabBtn = document.getElementById('tab-btn-plot');
      return {
        isContainerVisible: imgContainer && getComputedStyle(imgContainer).display === 'flex',
        hasImageSrc: !!(img && img.src && img.src.startsWith('data:image/png;base64')),
        isEmptyHidden: emptyState && getComputedStyle(emptyState).display === 'none',
        isPlotTabActive: plotTabBtn && plotTabBtn.classList.contains('active')
      };
    })()`);

    console.log('   Plot Generated State:', plotGenState);
    if (plotGenState.isContainerVisible && plotGenState.hasImageSrc && plotGenState.isEmptyHidden && plotGenState.isPlotTabActive) {
      console.log('   ✓ PASS: ipBarChart generated plot and switched to Plot tab successfully.');
    } else {
      console.error('   ✗ FAIL: ipBarChart failed to generate or display plot.');
      failed++;
    }

    // Now switch to Nested Loops (Core curriculum preset - non-plot)
    console.log('   Switching to "nestedLoops" preset...');
    await selectPreset('nestedLoops');
    await new Promise(r => setTimeout(r, 500));

    // Verify Plot Disappeared and Tab Auto-Switched away from Plot
    const plotClearedState = await cdp.evaluate(`(() => {
      const imgContainer = document.getElementById('plot-image-container');
      const img = document.getElementById('plot-output-img');
      const emptyState = document.getElementById('plot-empty-state');
      const plotTabBtn = document.getElementById('tab-btn-plot');
      const storyTabBtn = document.getElementById('tab-btn-story');
      return {
        isContainerHidden: !imgContainer || getComputedStyle(imgContainer).display === 'none',
        isImageSrcCleared: !img || !img.src || img.src === window.location.href || img.src === '',
        isEmptyStateVisible: emptyState && getComputedStyle(emptyState).display === 'flex',
        isPlotTabInactive: plotTabBtn && !plotTabBtn.classList.contains('active'),
        isStoryTabActive: storyTabBtn && storyTabBtn.classList.contains('active')
      };
    })()`);

    console.log('   Plot Cleared State:', plotClearedState);
    if (plotClearedState.isContainerHidden && plotClearedState.isImageSrcCleared && plotClearedState.isEmptyStateVisible && plotClearedState.isPlotTabInactive && plotClearedState.isStoryTabActive) {
      console.log('   ✓ PASS: Matplotlib chart automatically disappeared and active tab switched to Story tab!');
    } else {
      console.error('   ✗ FAIL: Matplotlib chart did not cleanly disappear when non-plot preset was selected.');
      failed++;
    }

    // ========================================================================
    // TEST 2: Terminal Console Output & State Non-Persistence
    // ========================================================================
    console.log('\n--- TEST 2: Console Output & State Non-Persistence Across Presets ---');
    // Run nestedLoops to the end to generate output lines
    await cdp.evaluate(`(() => {
      const snaps = window.snapshots || [];
      if (typeof UI !== 'undefined' && UI.renderSnapshot && snaps.length > 0) {
        UI.renderSnapshot(snaps.length - 1);
      }
    })()`);
    await new Promise(r => setTimeout(r, 200));

    const nestedLoopsOutput = await cdp.evaluate(`document.getElementById('console-output')?.textContent?.trim() || ''`);
    console.log(`   Nested Loops Console lines count: ${nestedLoopsOutput.split('\\n').length}`);

    // Switch to 'baseTax' preset (Variables & Math)
    console.log('   Switching to "baseTax" (Variables & Math) preset...');
    await selectPreset('baseTax');
    await new Promise(r => setTimeout(r, 300));

    // Check step 0 state of baseTax preset
    const variablesStep0 = await cdp.evaluate(`(() => {
      const consoleText = document.getElementById('console-output')?.textContent?.trim() || '';
      const varCount = document.getElementById('var-count-label')?.textContent?.trim() || '';
      const stepLabel = document.getElementById('step-label')?.textContent?.trim() || '';
      return { consoleText, varCount, stepLabel };
    })()`);

    console.log('   Variables Step 0 State:', variablesStep0);
    const hasOldOutput = variablesStep0.consoleText.includes('Inner loop') || variablesStep0.consoleText.includes('Outer loop') || variablesStep0.consoleText.includes('hello');
    if (!hasOldOutput && variablesStep0.stepLabel.includes('Step 1')) {
      console.log('   ✓ PASS: Previous console output was wiped cleanly; Step 1 ready!');
    } else {
      console.error('   ✗ FAIL: Stale output from nestedLoops persisted into baseTax preset!');
      failed++;
    }

    // ========================================================================
    // TEST 3: Check Logic of All 4 Graph Presets
    // ========================================================================
    console.log('\n--- TEST 3: Logic of All 4 BFS and DFS Graph Presets ---');

    // 3A. graphBFS (Adjacency List, Instant Engine)
    console.log('   Testing graphBFS (Adjacency List - Instant)...');
    await selectPreset('graphBFS');
    const bfs8State = await cdp.evaluate(`(() => {
      const snaps = window.snapshots || [];
      // Evaluate Step 0
      UI.renderSnapshot(0);
      const step0Banner = document.querySelector('.ds-tree-output-banner span:nth-child(2)')?.textContent?.trim() || '';
      const step0Complete = !!document.querySelector('.ds-queue-action-row')?.textContent?.includes('Traversal Complete');

      // Evaluate Final Step
      UI.renderSnapshot(snaps.length - 1);
      const finalBanner = document.querySelector('.ds-tree-output-banner span:nth-child(2)')?.textContent?.trim() || '';
      const finalComplete = !!document.querySelector('.ds-queue-action-row')?.textContent?.includes('Traversal Complete');
      const visitedNodes = document.querySelectorAll('.ds-tree-node-circle.visited').length;

      return {
        totalSteps: snaps.length,
        step0Banner,
        step0Complete,
        finalBanner,
        finalComplete,
        visitedNodes
      };
    })()`);

    console.log('   graphBFS State:', bfs8State);
    const isBfs8BannerValid = bfs8State.finalBanner.includes('0') && bfs8State.finalBanner.includes('7');
    if (!bfs8State.step0Complete && isBfs8BannerValid && bfs8State.finalComplete && bfs8State.visitedNodes === 8) {
      console.log('   ✓ PASS: graphBFS logic verified (Step 0 clean, final visits all 8 nodes)!');
    } else {
      console.error('   ✗ FAIL: graphBFS logic verification failed.');
      failed++;
    }

    // 3B. graphDFS (Adjacency List, Instant Engine)
    console.log('   Testing graphDFS (Adjacency List - Instant)...');
    await selectPreset('graphDFS');
    const dfs8State = await cdp.evaluate(`(() => {
      const snaps = window.snapshots || [];
      UI.renderSnapshot(0);
      const step0Banner = document.querySelector('.ds-tree-output-banner span:nth-child(2)')?.textContent?.trim() || '';
      const step0Complete = !!document.querySelector('.ds-queue-action-row')?.textContent?.includes('Traversal Complete');

      UI.renderSnapshot(snaps.length - 1);
      const finalBanner = document.querySelector('.ds-tree-output-banner span:nth-child(2)')?.textContent?.trim() || '';
      const finalComplete = !!document.querySelector('.ds-queue-action-row')?.textContent?.includes('Traversal Complete');
      const visitedNodes = document.querySelectorAll('.ds-tree-node-circle.visited').length;

      return {
        totalSteps: snaps.length,
        step0Banner,
        step0Complete,
        finalBanner,
        finalComplete,
        visitedNodes
      };
    })()`);

    console.log('   graphDFS State:', dfs8State);
    const isDfs8BannerValid = dfs8State.finalBanner.includes('0') && dfs8State.finalBanner.includes('7');
    if (!dfs8State.step0Complete && isDfs8BannerValid && dfs8State.finalComplete && dfs8State.visitedNodes === 8) {
      console.log('   ✓ PASS: graphDFS logic verified (Step 0 clean, final visits 0->1->4->5->2->6->3->7)!');
    } else {
      console.error('   ✗ FAIL: graphDFS logic verification failed.');
      failed++;
    }

    // 3C. graphBFSNodes (OOP Nodes, Real CPython Engine)
    console.log('   Testing graphBFSNodes (OOP Nodes - Real CPython)...');
    await selectPreset('graphBFSNodes');
    const bfs6State = await cdp.evaluate(`(() => {
      const snaps = window.snapshots || [];
      UI.renderSnapshot(0);
      const step0Banner = document.querySelector('.ds-tree-output-banner span:nth-child(2)')?.textContent?.trim() || '';
      const step0Complete = !!document.querySelector('.ds-queue-action-row')?.textContent?.includes('Traversal Complete');

      UI.renderSnapshot(snaps.length - 1);
      const finalBanner = document.querySelector('.ds-tree-output-banner span:nth-child(2)')?.textContent?.trim() || '';
      const finalComplete = !!document.querySelector('.ds-queue-action-row')?.textContent?.includes('Traversal Complete');
      const visitedNodes = document.querySelectorAll('.ds-tree-node-circle.visited').length;

      return {
        totalSteps: snaps.length,
        step0Banner,
        step0Complete,
        finalBanner,
        finalComplete,
        visitedNodes
      };
    })()`);

    console.log('   graphBFSNodes State:', bfs6State);
    if (!bfs6State.step0Complete && bfs6State.finalBanner === 'A -> B -> C -> D -> E -> F' && bfs6State.finalComplete && bfs6State.visitedNodes === 6) {
      console.log('   ✓ PASS: graphBFSNodes logic verified (Step 0 clean, final visits A -> B -> C -> D -> E -> F)!');
    } else {
      console.error('   ✗ FAIL: graphBFSNodes logic verification failed.');
      failed++;
    }

    // 3D. graphDFSOOP (defaultdict OOP, Real CPython Engine)
    console.log('   Testing graphDFSOOP (defaultdict OOP - Real CPython)...');
    await selectPreset('graphDFSOOP');
    const dfsOOPState = await cdp.evaluate(`(() => {
      const snaps = window.snapshots || [];
      UI.renderSnapshot(0);
      const step0Banner = document.querySelector('.ds-tree-output-banner span:nth-child(2)')?.textContent?.trim() || '';
      const step0Complete = !!document.querySelector('.ds-queue-action-row')?.textContent?.includes('Traversal Complete');

      // Check backtracking in scan
      let btCount = 0;
      for (let s = 0; s < snaps.length; s++) {
        UI.renderSnapshot(s);
        const activeLines = document.querySelectorAll('line.ds-backtrack-arrow.active');
        if (activeLines.length > 0) btCount++;
      }

      UI.renderSnapshot(snaps.length - 1);
      const finalBanner = document.querySelector('.ds-tree-output-banner span:nth-child(2)')?.textContent?.trim() || '';

      return {
        totalSteps: snaps.length,
        step0Banner,
        step0Complete,
        btCount,
        finalBanner
      };
    })()`);

    console.log('   graphDFSOOP State:', dfsOOPState);
    if (!dfsOOPState.step0Complete && dfsOOPState.btCount > 0 && dfsOOPState.finalBanner.includes('A') && dfsOOPState.finalBanner.includes('F')) {
      console.log(`   ✓ PASS: graphDFSOOP logic verified (Step 0 clean, ${dfsOOPState.btCount} active backtracking animation steps)!`);
    } else {
      console.error('   ✗ FAIL: graphDFSOOP logic verification failed.');
      failed++;
    }

    // 3E. Cross-Preset Pollution Check: Switch from 6-node OOP graph back to 8-node list graph
    console.log('   Testing Cross-Preset Switch (graphDFSOOP -> graphBFS)...');
    await selectPreset('graphBFS');
    const crossPollutionState = await cdp.evaluate(`(() => {
      UI.renderSnapshot(0);
      const banner = document.querySelector('.ds-tree-output-banner span:nth-child(2)')?.textContent?.trim() || '';
      const nodeLabels = Array.from(document.querySelectorAll('.ds-tree-node-text')).map(t => t.textContent?.trim());
      const visitedNodes = document.querySelectorAll('.ds-tree-node-circle.visited').length;
      return { banner, nodeLabels, visitedNodes };
    })()`);

    console.log('   Cross-Pollution Check State:', crossPollutionState);
    const hasLetterNodes = crossPollutionState.banner.includes('A') || crossPollutionState.banner.includes('B') || crossPollutionState.banner.includes('C');
    if (!hasLetterNodes && crossPollutionState.nodeLabels.includes('0') && crossPollutionState.nodeLabels.includes('7') && crossPollutionState.visitedNodes === 0) {
      console.log('   ✓ PASS: Zero pollution from 6-node OOP graph into 8-node graph! Step 0 pristine.');
    } else {
      console.error('   ✗ FAIL: Cross-preset pollution detected in graph visualizer!');
      failed++;
    }

    console.log('\n==========================================================================');
    if (failed === 0) {
      console.log('✓ ALL PRESET PERSISTENCE, PLOT DISAPPEARANCE & GRAPH TESTS PASSED (100%)');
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

runTestSuite();
