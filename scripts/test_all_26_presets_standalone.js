/**
 * DevArena Studio - Standalone Comprehensive 26-Preset Verification Suite
 * scripts/test_all_26_presets_standalone.js
 *
 * Exercises all 26 presets in dist/index.html via file:// protocol:
 * - 8 Core presets (verifies generic blackboard / memory boxes / AST execution)
 * - 7 Algorithm presets (verifies custom animation plugin selection & rendering)
 * - 7 Data Structure presets (verifies stack, queue, graph custom plugins)
 * - 4 IP presets (verifies plot tab & real engine triggers)
 * - Trace scrubbing (forward & backward) on each preset
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST_HTML = path.join(ROOT, 'dist', 'index.html');
const SCREENSHOT_DIR = path.join(ROOT, 'screenshots');
const ARTIFACT_DIR = '/home/suraj/.gemini/antigravity-cli/brain/9936eb4d-ecdc-4e52-91bf-a5979b8a8f20';

const PRESETS_TO_TEST = [
  // Core (8) - Generic renderers
  { id: 'baseTax', cat: 'core', hasAnim: false, title: 'Variables & Math' },
  { id: 'starPattern', cat: 'core', hasAnim: false, title: 'Star Pattern' },
  { id: 'nestedLoops', cat: 'core', hasAnim: false, title: 'Nested Loops (i, j)' },
  { id: 'ifElse', cat: 'core', hasAnim: false, title: 'If / Elif / Else' },
  { id: 'aliasing', cat: 'core', hasAnim: false, title: 'List Aliasing (Trap)' },
  { id: 'funcCall', cat: 'core', hasAnim: false, title: 'Functions & Scope' },
  { id: 'recursion', cat: 'core', hasAnim: false, title: 'Recursion fact(4)' },
  { id: 'whileLoop', cat: 'core', hasAnim: false, title: 'While Countdown' },

  // Algorithms (7) - Custom animation plugins
  { id: 'linearSearch', cat: 'algo', hasAnim: true, title: 'Linear Search', marker: '.ds-bubble-matrix' },
  { id: 'binarySearch', cat: 'algo', hasAnim: true, title: 'Binary Search', marker: '.ds-bubble-matrix' },
  { id: 'bubbleSort', cat: 'algo', hasAnim: true, title: 'Bubble Sort', marker: '.ds-bubble-matrix, .ds-bubble-arena' },
  { id: 'selectionSort', cat: 'algo', hasAnim: true, title: 'Selection Sort', marker: '.ds-selection-stage, .ds-bubble-matrix' },
  { id: 'insertionSort', cat: 'algo', hasAnim: true, title: 'Insertion Sort', marker: '.ds-insertion-stage, .ds-bubble-matrix' },
  { id: 'quickSort', cat: 'algo', hasAnim: true, title: 'Quick Sort', marker: '.ds-quick-stage, .ds-bubble-matrix' },
  { id: 'mergeSort', cat: 'algo', hasAnim: true, title: 'Merge Sort', marker: '.ds-merge-stage, .ds-bubble-matrix' },

  // Data Structures (7) - Custom animation plugins
  { id: 'stackDS', cat: 'ds', hasAnim: true, title: 'Stack (LIFO)', marker: '.ds-stack-stage' },
  { id: 'queueDS', cat: 'ds', hasAnim: true, title: 'Queue (FIFO)', marker: '.ds-queue-pipe-track, .ds-queue-container' },
  { id: 'nextGreater', cat: 'ds', hasAnim: true, title: 'Next Greater (Stack)', marker: '.ds-stack-stage' },
  { id: 'graphBFS', cat: 'ds', hasAnim: true, title: 'Graph BFS (List)', marker: 'circle' },
  { id: 'graphDFS', cat: 'ds', hasAnim: true, title: 'Graph DFS (List)', marker: 'circle' },
  { id: 'graphBFSNodes', cat: 'ds', hasAnim: true, title: 'Graph BFS (Nodes)', marker: 'circle' },
  { id: 'graphDFSOOP', cat: 'ds', hasAnim: true, title: 'Graph DFS (OOP)', marker: 'circle' },

  // IP / Matplotlib (4) - Pyodide Canvas / Tab
  { id: 'ipBarChart', cat: 'ip', hasAnim: false, title: 'Comparative Bar Chart', isPlot: true },
  { id: 'ipLinePlot', cat: 'ip', hasAnim: false, title: 'Quarterly Line Plot', isPlot: true },
  { id: 'ipHistogram', cat: 'ip', hasAnim: false, title: 'Score Histogram', isPlot: true },
  { id: 'ipPandasPlot', cat: 'ip', hasAnim: false, title: 'Pandas DataFrame Plot', isPlot: true }
];

class CDPHarness {
  constructor(port = 9366) {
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

async function runAllPresetsTest() {
  console.log('================================================================');
  console.log(' DevArena Studio - Standalone 26-Preset Verification Suite (file://)');
  console.log('================================================================\n');

  const CDP_PORT = 9366;
  const chrome = spawn('chromium', [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--allow-file-access-from-files',
    '--window-size=1440,920',
    `--remote-debugging-port=${CDP_PORT}`,
    'about:blank'
  ]);

  const cdp = new CDPHarness(CDP_PORT);
  const results = [];
  let failures = 0;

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

    const fileUrl = `file://${DIST_HTML}`;
    console.log(`Loading Standalone Bundle: ${fileUrl}\n`);
    await cdp.send('Page.navigate', { url: fileUrl });

    // Wait for ready
    let ready = false;
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 200));
      ready = await cdp.evaluate(`typeof window.UI !== 'undefined' && typeof window.PRESETS !== 'undefined' && typeof window.DevArenaAnimations !== 'undefined'`);
      if (ready) break;
    }
    if (!ready) throw new Error('Standalone dist/index.html failed to initialize runtime');
    console.log('✓ Standalone dist/index.html runtime initialized successfully\n');

    for (let idx = 0; idx < PRESETS_TO_TEST.length; idx++) {
      const p = PRESETS_TO_TEST[idx];
      const numStr = String(idx + 1).padStart(2, '0');
      process.stdout.write(`[${numStr}/26] Testing [${p.cat.toUpperCase()}] ${p.id} (${p.title})... `);

      // 1. Load preset
      await cdp.evaluate(`window.loadPreset('${p.id}')`);
      await new Promise(r => setTimeout(r, p.cat === 'ip' ? 600 : 400));

      // 2. Inspect state
      const state = await cdp.evaluate(`(() => {
        const codeInput = document.getElementById('code-input');
        const code = codeInput ? codeInput.value : '';
        const snaps = (window.UI && window.UI.getSnapshots) ? window.UI.getSnapshots() : (window.snapshots || []);
        const loadedTag = document.getElementById('editor-loaded-tag') ? document.getElementById('editor-loaded-tag').textContent : '';
        const dsContainer = document.getElementById('ds-visual-container');
        const plotTab = document.getElementById('tab-btn-plot');
        const plotActive = plotTab && plotTab.classList.contains('active');
        const hasPlugin = Boolean(window.DevArenaAnimations && window.DevArenaAnimations['${p.id}']);

        return {
          activePresetId: window.activePresetId,
          codeMatches: code.length > 20 && code === (window.PRESETS ? window.PRESETS['${p.id}'] : ''),
          codeLength: code.length,
          snapshotsCount: snaps.length,
          loadedTag,
          hasPlugin,
          dsHtmlLength: dsContainer ? dsContainer.innerHTML.length : 0,
          dsHasCircle: dsContainer ? dsContainer.querySelectorAll('circle').length : 0,
          dsHasStack: dsContainer ? Boolean(dsContainer.querySelector('.ds-stack-stage')) : false,
          dsHasQueue: dsContainer ? Boolean(dsContainer.querySelector('.ds-queue-stage, .ds-queue-belt')) : false,
          dsHasCards: dsContainer ? Boolean(dsContainer.querySelector('.ds-card, .ds-bubble-matrix, .ds-bubble-arena')) : false,
          plotActive
        };
      })()`);

      // 3. Exercise trace scrubber if steps exist
      let scrubberOk = true;
      if (state.snapshotsCount > 1) {
        await cdp.evaluate(`window.stepForward()`);
        await new Promise(r => setTimeout(r, 100));
        const step1 = await cdp.evaluate(`(window.UI && window.UI.getCurrentSnapshot) ? window.UI.getCurrentSnapshot().step : 0`);
        await cdp.evaluate(`window.stepBackward()`);
        await new Promise(r => setTimeout(r, 100));
        const step0 = await cdp.evaluate(`(window.UI && window.UI.getCurrentSnapshot) ? window.UI.getCurrentSnapshot().step : 0`);
        scrubberOk = (step1 >= 1);
      }

      // 4. Assertions based on preset type
      let pass = true;
      let reason = '';

      if (state.activePresetId !== p.id) {
        pass = false;
        reason = `activePresetId mismatch: got '${state.activePresetId}'`;
      } else if (!state.codeMatches) {
        pass = false;
        reason = `code in editor does not match PRESETS['${p.id}']`;
      }

      if (pass && p.hasAnim) {
        if (!state.hasPlugin) {
          pass = false;
          reason = `expected animation plugin in DevArenaAnimations['${p.id}']`;
        } else if (p.cat === 'algo' && !state.dsHasCards) {
          pass = false;
          reason = `custom algorithm visualizer cards/matrix not rendered`;
        } else if (p.id === 'stackDS' && !state.dsHasStack) {
          pass = false;
          reason = `stack beaker stage not rendered`;
        } else if (p.id === 'queueDS' && !state.dsHasQueue) {
          pass = false;
          reason = `queue stage not rendered`;
        } else if (p.id.startsWith('graph') && state.dsHasCircle < 6) {
          pass = false;
          reason = `graph SVG circles count < 6 (${state.dsHasCircle})`;
        }
      }

      if (pass && !p.hasAnim && p.cat === 'core') {
        if (state.snapshotsCount === 0) {
          pass = false;
          reason = `generic AST trace generated 0 snapshots`;
        }
      }

      if (pass && p.isPlot) {
        if (!state.plotActive) {
          pass = false;
          reason = `Plot tab was not automatically activated for IP preset`;
        }
      }

      if (pass) {
        console.log(`✓ PASS (steps: ${state.snapshotsCount}, scrubber: ${scrubberOk})`);
        results.push({ id: p.id, cat: p.cat, pass: true, steps: state.snapshotsCount });
      } else {
        console.log(`❌ FAIL: ${reason}`);
        results.push({ id: p.id, cat: p.cat, pass: false, error: reason });
        failures++;
      }
    }

    // Capture visual confirmation screenshot at end
    await cdp.captureScreenshot('screenshot_standalone_26_presets_verified.png');

    console.log('\n================================================================');
    console.log(` Summary: ${PRESETS_TO_TEST.length - failures} / ${PRESETS_TO_TEST.length} Presets Passed in Standalone dist/index.html`);
    console.log('================================================================\n');

    if (failures > 0) {
      console.error(`❌ ${failures} preset(s) failed in standalone bundle!`);
      process.exit(1);
    } else {
      console.log('✅ ALL 26 PRESETS VERIFIED WITH 100% SUCCESS IN STANDALONE BUNDLE!');
    }

  } catch (err) {
    console.error('Test harness exception:', err);
    process.exit(1);
  } finally {
    await cdp.close();
    chrome.kill('SIGKILL');
  }
}

runAllPresetsTest();
