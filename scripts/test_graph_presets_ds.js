/**
 * DevArena Studio - Graph Presets & Data Structure Visualizer Verification Suite
 * scripts/test_graph_presets_ds.js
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

function createServer(port = 8246) {
  return new Promise((resolve) => {
    const mimeTypes = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.mjs': 'text/javascript',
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
        'Content-Length': stat.size,
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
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
  constructor(port = 9355) {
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
  console.log('DevArena Studio: Graph Presets & Data Structures Visualizer Verification');
  console.log('==========================================================================\n');

  const HTTP_PORT = 8246;
  const CDP_PORT = 9355;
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

    // Wait for page ready
    let ready = false;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      ready = await cdp.evaluate(`typeof window.PRESETS !== 'undefined' && typeof window.DataStructuresVisualizer !== 'undefined'`);
      if (ready) break;
    }
    if (!ready) throw new Error('DevArena Studio failed to load within timeout');
    console.log('✓ DevArena Studio loaded successfully\n');

    // Helper to select preset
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
      await new Promise(r => setTimeout(r, 600));
    }

    // ------------------------------------------------------------------------
    // Test 1: Simpler Graph BFS (Adjacency List)
    // ------------------------------------------------------------------------
    console.log('--- 1. Testing Simpler Graph BFS (graphBFS) ---');
    await selectPreset('graphBFS');
    const bfsSimpler = await cdp.evaluate(`(() => {
      const dsTabBtn = document.getElementById('tab-btn-ds');
      const dsTabContent = document.getElementById('tab-content-ds');
      const container = document.getElementById('ds-visual-container');
      const circles = container ? container.querySelectorAll('circle').length : 0;
      const lines = container ? container.querySelectorAll('line, path').length : 0;
      const hasNoDs = container && container.textContent.includes('No active Data Structure');
      const currentEng = window.currentEngine;
      return {
        tabActive: dsTabContent.style.display !== 'none' || dsTabBtn.classList.contains('active'),
        circleCount: circles,
        lineCount: lines,
        hasNoDs,
        currentEng,
        titleText: container ? container.querySelector('.ds-graph-single-wrapper')?.textContent?.slice(0, 50).trim() : ''
      };
    })()`);

    console.log('   BFS Simpler State:', JSON.stringify(bfsSimpler));
    if (bfsSimpler.tabActive && bfsSimpler.circleCount >= 8 && !bfsSimpler.hasNoDs) {
      console.log('   ✓ PASS: Simpler Graph BFS rendered 8+ nodes with active DS visualizer');
    } else {
      console.error('   ✗ FAIL: Simpler Graph BFS failed DS visualization check');
      failed++;
    }
    await cdp.captureScreenshot('screenshot_graph_bfs_simpler_ds.png');

    // ------------------------------------------------------------------------
    // Test 2: Simpler Graph DFS (Adjacency List)
    // ------------------------------------------------------------------------
    console.log('\n--- 2. Testing Simpler Graph DFS (graphDFS) ---');
    await selectPreset('graphDFS');
    const dfsSimpler = await cdp.evaluate(`(() => {
      const dsTabBtn = document.getElementById('tab-btn-ds');
      const dsTabContent = document.getElementById('tab-content-ds');
      const container = document.getElementById('ds-visual-container');
      const circles = container ? container.querySelectorAll('circle').length : 0;
      const lines = container ? container.querySelectorAll('line, path').length : 0;
      const hasNoDs = container && container.textContent.includes('No active Data Structure');
      const currentEng = window.currentEngine;
      return {
        tabActive: dsTabContent.style.display !== 'none' || dsTabBtn.classList.contains('active'),
        circleCount: circles,
        lineCount: lines,
        hasNoDs,
        currentEng,
        titleText: container ? container.querySelector('.ds-graph-single-wrapper')?.textContent?.slice(0, 50).trim() : ''
      };
    })()`);

    console.log('   DFS Simpler State:', JSON.stringify(dfsSimpler));
    if (dfsSimpler.tabActive && dfsSimpler.circleCount >= 8 && !dfsSimpler.hasNoDs) {
      console.log('   ✓ PASS: Simpler Graph DFS rendered 8+ nodes with active DS visualizer');
    } else {
      console.error('   ✗ FAIL: Simpler Graph DFS failed DS visualization check');
      failed++;
    }
    await cdp.captureScreenshot('screenshot_graph_dfs_simpler_ds.png');

    // ------------------------------------------------------------------------
    // Test 3: Advanced Graph BFS (Nodes & OOP)
    // ------------------------------------------------------------------------
    console.log('\n--- 3. Testing Advanced Graph BFS Nodes & OOP (graphBFSNodes) ---');
    await selectPreset('graphBFSNodes');
    const bfsNodes = await cdp.evaluate(`(() => {
      const dsTabBtn = document.getElementById('tab-btn-ds');
      const dsTabContent = document.getElementById('tab-content-ds');
      const container = document.getElementById('ds-visual-container');
      const circles = container ? container.querySelectorAll('circle').length : 0;
      const lines = container ? container.querySelectorAll('line, path').length : 0;
      const hasNoDs = container && container.textContent.includes('No active Data Structure');
      const currentEng = window.currentEngine;
      return {
        tabActive: dsTabContent.style.display !== 'none' || dsTabBtn.classList.contains('active'),
        circleCount: circles,
        lineCount: lines,
        hasNoDs,
        currentEng,
        titleText: container ? container.querySelector('.ds-graph-single-wrapper')?.textContent?.slice(0, 50).trim() : ''
      };
    })()`);

    console.log('   BFS Nodes State:', JSON.stringify(bfsNodes));
    if (bfsNodes.tabActive && bfsNodes.circleCount >= 6 && !bfsNodes.hasNoDs) {
      console.log('   ✓ PASS: Advanced Graph BFS (Nodes) rendered 6+ nodes with active DS visualizer');
    } else {
      console.error('   ✗ FAIL: Advanced Graph BFS (Nodes) failed DS visualization check');
      failed++;
    }
    await cdp.captureScreenshot('screenshot_graph_bfs_nodes_ds.png');

    // ------------------------------------------------------------------------
    // Test 4: Advanced Graph DFS (defaultdict & Stack OOP)
    // ------------------------------------------------------------------------
    console.log('\n--- 4. Testing Advanced Graph DFS OOP (graphDFSOOP) ---');
    await selectPreset('graphDFSOOP');
    const dfsOOP = await cdp.evaluate(`(() => {
      const dsTabBtn = document.getElementById('tab-btn-ds');
      const dsTabContent = document.getElementById('tab-content-ds');
      const container = document.getElementById('ds-visual-container');
      const circles = container ? container.querySelectorAll('circle').length : 0;
      const lines = container ? container.querySelectorAll('line, path').length : 0;
      const hasNoDs = container && container.textContent.includes('No active Data Structure');
      const currentEng = window.currentEngine;
      return {
        tabActive: dsTabContent.style.display !== 'none' || dsTabBtn.classList.contains('active'),
        circleCount: circles,
        lineCount: lines,
        hasNoDs,
        currentEng,
        titleText: container ? container.querySelector('.ds-graph-single-wrapper')?.textContent?.slice(0, 50).trim() : ''
      };
    })()`);

    console.log('   DFS OOP State:', JSON.stringify(dfsOOP));
    if (dfsOOP.tabActive && dfsOOP.circleCount >= 6 && !dfsOOP.hasNoDs) {
      console.log('   ✓ PASS: Advanced Graph DFS (OOP) rendered 6+ nodes with active DS visualizer');
    } else {
      console.error('   ✗ FAIL: Advanced Graph DFS (OOP) failed DS visualization check');
      failed++;
    }
    await cdp.captureScreenshot('screenshot_graph_dfs_oop_ds.png');

    console.log('\n==========================================================================');
    if (failed === 0) {
      console.log('✓ ALL 4 GRAPH PRESETS & DS VISUALIZERS VERIFIED WITH 100% SUCCESS');
    } else {
      console.error(`✗ TEST SUITE FAILED WITH ${failed} ERRORS`);
    }
    console.log('==========================================================================\n');

  } catch (err) {
    console.error('Test Suite encountered unhandled exception:', err);
    failed++;
  } finally {
    await cdp.close();
    chrome.kill();
    server.close();
    if (failed > 0) process.exit(1);
  }
}

runTestSuite();
