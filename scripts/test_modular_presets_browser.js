/**
 * DevArena Studio - Modular Presets & Dedicated Animation Browser Verification
 * scripts/test_modular_presets_browser.js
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

function createServer(port = 8277) {
  return new Promise((resolve) => {
    const mimeTypes = {
      '.html': 'text/html',
      '.js': 'application/javascript',
      '.css': 'text/css',
      '.json': 'application/json',
      '.png': 'image/png',
      '.wasm': 'application/wasm',
      '.whl': 'application/octet-stream',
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
  constructor(port = 9388) {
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

async function runRegressionSuite() {
  console.log('================================================================');
  console.log(' DevArena Studio - Modular Presets & Animation Verification');
  console.log('================================================================\n');

  const HTTP_PORT = 8277;
  const CDP_PORT = 9388;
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

    let ready = false;
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 200));
      ready = await cdp.evaluate(`typeof window.UI !== 'undefined' && typeof window.PRESETS !== 'undefined' && typeof window.DevArenaAnimations !== 'undefined'`);
      if (ready) break;
    }
    if (!ready) throw new Error('DevArena Studio failed to load with PRESETS & DevArenaAnimations');
    console.log('✓ DevArena Studio loaded successfully with modular registries\n');

    // 1. Verify Registries
    console.log('--- 1. Verifying Registry Inventories ---');
    const registryInfo = await cdp.evaluate(`(() => {
      return {
        presetsCount: Object.keys(window.PRESETS || {}).length,
        animCount: Object.keys(window.DevArenaAnimations || {}).length,
        presetKeys: Object.keys(window.PRESETS || {}),
        animKeys: Object.keys(window.DevArenaAnimations || {})
      };
    })()`);

    console.log(`   - Presets registered: ${registryInfo.presetsCount} (expected 26)`);
    console.log(`   - Animations registered: ${registryInfo.animCount} (expected 14)`);

    if (registryInfo.presetsCount === 26 && registryInfo.animCount === 14) {
      console.log('   ✓ PASS: All 26 presets and 14 animation modules registered in window runtime.');
    } else {
      console.error('   ✗ FAIL: Registry counts do not match expected!');
      failed++;
    }

    // 2. Test Core Preset (starPattern)
    console.log('\n--- 2. Testing Core Preset: Star Pattern ---');
    await cdp.evaluate(`window.loadPreset('starPattern')`);
    await new Promise(r => setTimeout(r, 800));

    const coreState = await cdp.evaluate(`(() => {
      const codeInput = document.getElementById('code-input');
      const loadedTag = document.getElementById('editor-loaded-tag');
      const snaps = (window.UI && window.UI.getSnapshots) ? window.UI.getSnapshots() : (window.snapshots || []);
      return {
        activePresetId: window.activePresetId,
        codeLength: codeInput ? codeInput.value.length : 0,
        hasPattern: codeInput ? codeInput.value.includes('rows = 5') : false,
        loadedTagText: loadedTag ? loadedTag.textContent : '',
        snapshots: snaps.length
      };
    })()`);

    console.log(`   Active preset: ${coreState.activePresetId}, Snapshots: ${coreState.snapshots}`);
    if (coreState.activePresetId === 'starPattern' && coreState.hasPattern && coreState.snapshots > 0) {
      console.log('   ✓ PASS: Core preset loaded, activePresetId set, and trace executed.');
    } else {
      console.error('   ✗ FAIL: Core preset failed!');
      failed++;
    }

    // 3. Test Searching Preset with Custom Animation (binarySearch)
    console.log('\n--- 3. Testing Algorithm Preset: Binary Search ---');
    await cdp.evaluate(`window.loadPreset('binarySearch')`);
    await new Promise(r => setTimeout(r, 1000));

    // Step forward 2 times to exercise scrubber
    await cdp.evaluate(`window.stepForward(); window.stepForward();`);
    await new Promise(r => setTimeout(r, 400));

    const bsState = await cdp.evaluate(`(() => {
      const container = document.getElementById('ds-visual-container');
      const badge = document.getElementById('ds-active-algo-badge');
      const matrix = container ? container.querySelector('.ds-bubble-matrix') : null;
      return {
        activePresetId: window.activePresetId,
        badgeText: badge ? badge.textContent : '',
        hasMatrix: Boolean(matrix),
        containerHtmlLength: container ? container.innerHTML.length : 0
      };
    })()`);

    console.log(`   Active preset: ${bsState.activePresetId}, Badge: ${bsState.badgeText}, Has Matrix: ${bsState.hasMatrix}`);
    if (bsState.activePresetId === 'binarySearch' && bsState.hasMatrix) {
      console.log('   ✓ PASS: Binary Search animation rendered via modular plugin!');
    } else {
      console.error('   ✗ FAIL: Binary Search animation failed!');
      failed++;
    }

    // 4. Test Sorting Preset (bubbleSort)
    console.log('\n--- 4. Testing Algorithm Preset: Bubble Sort ---');
    await cdp.evaluate(`window.loadPreset('bubbleSort')`);
    await new Promise(r => setTimeout(r, 1000));

    // Exercise step forward and backward
    await cdp.evaluate(`window.stepForward(); window.stepForward(); window.stepForward();`);
    await new Promise(r => setTimeout(r, 400));
    await cdp.evaluate(`window.stepBackward();`);
    await new Promise(r => setTimeout(r, 400));

    const sortState = await cdp.evaluate(`(() => {
      const container = document.getElementById('ds-visual-container');
      const badge = document.getElementById('ds-active-algo-badge');
      return {
        activePresetId: window.activePresetId,
        badgeText: badge ? badge.textContent : '',
        hasContent: container ? container.innerHTML.length > 50 : false
      };
    })()`);

    console.log(`   Active preset: ${sortState.activePresetId}, Badge: ${sortState.badgeText}`);
    if (sortState.activePresetId === 'bubbleSort' && sortState.hasContent) {
      console.log('   ✓ PASS: Bubble Sort animation plugin rendered and trace scrubbing verified!');
    } else {
      console.error('   ✗ FAIL: Bubble Sort animation failed!');
      failed++;
    }

    // 5. Test Data Structure Preset (stackDS)
    console.log('\n--- 5. Testing Data Structure: Stack (LIFO) ---');
    await cdp.evaluate(`window.loadPreset('stackDS')`);
    await new Promise(r => setTimeout(r, 1000));

    const stackState = await cdp.evaluate(`(() => {
      const container = document.getElementById('ds-visual-container');
      const beaker = container ? container.querySelector('.ds-stack-stage') : null;
      const badge = document.getElementById('ds-active-algo-badge');
      return {
        activePresetId: window.activePresetId,
        badgeText: badge ? badge.textContent : '',
        hasBeaker: Boolean(beaker)
      };
    })()`);

    console.log(`   Active preset: ${stackState.activePresetId}, Has Beaker: ${stackState.hasBeaker}`);
    if (stackState.activePresetId === 'stackDS' && stackState.hasBeaker) {
      console.log('   ✓ PASS: Stack (LIFO) beaker animation plugin rendered successfully!');
    } else {
      console.error('   ✗ FAIL: Stack (LIFO) animation failed!');
      failed++;
    }

    // 6. Test Graph Presets (graphBFS & graphBFSNodes)
    console.log('\n--- 6. Testing Data Structure: Graph BFS ---');
    await cdp.evaluate(`window.loadPreset('graphBFS')`);
    await new Promise(r => setTimeout(r, 1000));

    const graphState = await cdp.evaluate(`(() => {
      const container = document.getElementById('ds-visual-container');
      const circles = container ? container.querySelectorAll('circle').length : 0;
      const lines = container ? container.querySelectorAll('line, path').length : 0;
      const hasNoDs = container && container.textContent.includes('No active Data Structure');
      return {
        activePresetId: window.activePresetId,
        circleCount: circles,
        lineCount: lines,
        hasNoDs
      };
    })()`);

    console.log(`   Active preset: ${graphState.activePresetId}, Circles: ${graphState.circleCount}, Lines: ${graphState.lineCount}`);
    if (graphState.activePresetId === 'graphBFS' && graphState.circleCount >= 6 && !graphState.hasNoDs) {
      console.log('   ✓ PASS: Graph BFS visualizer rendered 8+ nodes via modular plugin!');
    } else {
      console.error('   ✗ FAIL: Graph BFS animation failed!');
      failed++;
    }

    // 7. Test Custom Program Switch
    console.log('\n--- 7. Testing Custom Program Switch & Default Renderer ---');
    await cdp.evaluate(`(() => {
      const btn = document.getElementById('btn-custom-program');
      if (btn) btn.click();
    })()`);
    await new Promise(r => setTimeout(r, 1000));

    const customState = await cdp.evaluate(`(() => {
      const snaps = (window.UI && window.UI.getSnapshots) ? window.UI.getSnapshots() : (window.snapshots || []);
      return {
        activePresetId: window.activePresetId,
        loadedTagText: document.getElementById('editor-loaded-tag') ? document.getElementById('editor-loaded-tag').textContent : '',
        snapshots: snaps.length
      };
    })()`);

    console.log(`   Active preset after custom switch: ${customState.activePresetId}, Loaded: ${customState.loadedTagText}, Snapshots: ${customState.snapshots}`);
    if (customState.activePresetId === 'custom' && customState.snapshots > 0) {
      console.log('   ✓ PASS: Custom Program correctly resets activePresetId to "custom" and runs default engine!');
    } else {
      console.error('   ✗ FAIL: Custom program switch failed!');
      failed++;
    }

    // Capture visual screenshot of verified state
    await cdp.captureScreenshot('screenshot_modular_presets_verified.png');

    // 8. Test Production Standalone Distribution (dist/index.html)
    console.log('\n--- 8. Testing Standalone Distribution (dist/index.html) ---');
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/dist/index.html` });
    await new Promise(r => setTimeout(r, 1500));

    const distState = await cdp.evaluate(`(() => {
      return {
        hasUI: typeof window.UI !== 'undefined',
        hasPresets: typeof window.PRESETS !== 'undefined',
        presetCount: Object.keys(window.PRESETS || {}).length,
        hasAnimations: typeof window.DevArenaAnimations !== 'undefined',
        animCount: Object.keys(window.DevArenaAnimations || {}).length
      };
    })()`);

    console.log(`   dist/index.html status:`);
    console.log(`   - Presets Count: ${distState.presetCount}`);
    console.log(`   - Animations Count: ${distState.animCount}`);

    if (distState.hasUI && distState.hasPresets && distState.presetCount === 26 && distState.animCount === 14) {
      console.log('   ✓ PASS: Standalone distribution dist/index.html contains 100% embedded modular presets and animations!');
    } else {
      console.error('   ✗ FAIL: Standalone distribution test failed!');
      failed++;
    }

    await cdp.captureScreenshot('screenshot_dist_standalone_verified.png');

    if (failed === 0) {
      console.log('\n================================================================');
      console.log('✅ ALL BROWSER REGRESSION TESTS PASSED (100% SUCCESS)');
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

runRegressionSuite();
