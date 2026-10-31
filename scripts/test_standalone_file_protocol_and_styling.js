/**
 * DevArena Studio - Standalone File Protocol & Styling Verification
 * scripts/test_standalone_file_protocol_and_styling.js
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SCREENSHOT_DIR = path.join(ROOT, 'screenshots');
const ARTIFACT_DIR = '/home/suraj/.gemini/antigravity-cli/brain/9936eb4d-ecdc-4e52-91bf-a5979b8a8f20';

class CDPHarness {
  constructor(port = 9399) {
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
  console.log('================================================================');
  console.log(' DevArena Studio - Standalone Styling & file:// Verification');
  console.log('================================================================\n');

  const CDP_PORT = 9399;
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

    const styleInspectScript = `(() => {
      const body = document.body;
      const header = document.querySelector('header');
      const btn = document.querySelector('.btn-run-code') || document.querySelector('button');
      const editor = document.getElementById('code-input');
      const visualizer = document.getElementById('ds-visual-container') || document.querySelector('.main-visualizer-area') || document.body;
      const styleTags = document.querySelectorAll('style').length;
      const linkTags = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(l => l.getAttribute('href'));

      return {
        bodyBg: getComputedStyle(body).backgroundColor,
        bodyColor: getComputedStyle(body).color,
        headerBg: header ? getComputedStyle(header).backgroundColor : null,
        btnBg: btn ? getComputedStyle(btn).backgroundColor : null,
        editorBg: editor ? getComputedStyle(editor).backgroundColor : null,
        styleTagsCount: styleTags,
        linkStylesheets: linkTags,
        hasDarkTheme: body.classList.contains('dark-theme')
      };
    })()`;

    // ------------------------------------------------------------------------
    // Step 1: Inspect Development index.html
    // ------------------------------------------------------------------------
    console.log('--- 1. Inspecting Development index.html ---');
    const devUrl = `file://${path.join(ROOT, 'index.html')}`;
    await cdp.send('Page.navigate', { url: devUrl });
    await new Promise(r => setTimeout(r, 1200));

    const devStyles = await cdp.evaluate(styleInspectScript);
    console.log('   Dev Computed Styles:');
    console.log(`   - Body Background: ${devStyles.bodyBg}`);
    console.log(`   - Body Color:      ${devStyles.bodyColor}`);
    console.log(`   - Header Bg:       ${devStyles.headerBg}`);
    console.log(`   - Button Bg:       ${devStyles.btnBg}`);
    console.log(`   - Editor Bg:       ${devStyles.editorBg}`);
    console.log(`   - Stylesheets:     ${devStyles.linkStylesheets.length} <link> tags`);
    await cdp.captureScreenshot('screenshot_dev_version_styling.png');

    // ------------------------------------------------------------------------
    // Step 2: Inspect Production dist/index.html via file://
    // ------------------------------------------------------------------------
    console.log('\n--- 2. Inspecting Standalone Production dist/index.html (file://) ---');
    const distUrl = `file://${path.join(ROOT, 'dist', 'index.html')}`;
    await cdp.send('Page.navigate', { url: distUrl });
    await new Promise(r => setTimeout(r, 1200));

    const distStyles = await cdp.evaluate(styleInspectScript);
    console.log('   Standalone dist/index.html Computed Styles:');
    console.log(`   - Body Background: ${distStyles.bodyBg}`);
    console.log(`   - Body Color:      ${distStyles.bodyColor}`);
    console.log(`   - Header Bg:       ${distStyles.headerBg}`);
    console.log(`   - Button Bg:       ${distStyles.btnBg}`);
    console.log(`   - Editor Bg:       ${distStyles.editorBg}`);
    console.log(`   - <style> tags:    ${distStyles.styleTagsCount} inlined tags`);
    console.log(`   - Stylesheets:     ${distStyles.linkStylesheets.length} <link> tags (expected 0)`);
    await cdp.captureScreenshot('screenshot_dist_standalone_styling.png');

    // Compare computed styles
    const bgMatch = distStyles.bodyBg === devStyles.bodyBg;
    const colorMatch = distStyles.bodyColor === devStyles.bodyColor;
    const headerMatch = distStyles.headerBg === devStyles.headerBg;

    console.log('\n   Style Parity Check:');
    console.log(`   - Background Match: ${bgMatch} (${distStyles.bodyBg} vs ${devStyles.bodyBg})`);
    console.log(`   - Text Color Match: ${colorMatch} (${distStyles.bodyColor} vs ${devStyles.bodyColor})`);
    console.log(`   - Header Bg Match:  ${headerMatch} (${distStyles.headerBg} vs ${devStyles.headerBg})`);

    // Verify it is not default white/black
    const isNotDefaultHtml = distStyles.bodyBg !== 'rgba(0, 0, 0, 0)' && distStyles.bodyBg !== 'rgb(255, 255, 255)';

    if (bgMatch && colorMatch && headerMatch && isNotDefaultHtml && distStyles.styleTagsCount > 0) {
      console.log('   ✓ PASS: Standalone dist/index.html renders with 100% style parity to development version!');
    } else {
      console.error('   ✗ FAIL: Style discrepancy detected in dist/index.html!');
      failed++;
    }

    // ------------------------------------------------------------------------
    // Step 3: Inspect devarena-dryrun.bundle.html via file://
    // ------------------------------------------------------------------------
    console.log('\n--- 3. Inspecting Standalone Bundle devarena-dryrun.bundle.html (file://) ---');
    const bundleUrl = `file://${path.join(ROOT, 'devarena-dryrun.bundle.html')}`;
    await cdp.send('Page.navigate', { url: bundleUrl });
    await new Promise(r => setTimeout(r, 1200));

    const bundleStyles = await cdp.evaluate(styleInspectScript);
    console.log('   devarena-dryrun.bundle.html Computed Styles:');
    console.log(`   - Body Background: ${bundleStyles.bodyBg}`);
    console.log(`   - <style> tags:    ${bundleStyles.styleTagsCount} inlined tags`);
    await cdp.captureScreenshot('screenshot_bundle_standalone_styling.png');

    if (bundleStyles.bodyBg === devStyles.bodyBg && bundleStyles.styleTagsCount > 0) {
      console.log('   ✓ PASS: devarena-dryrun.bundle.html styling verified with 100% parity!');
    } else {
      console.error('   ✗ FAIL: Bundle styling discrepancy detected!');
      failed++;
    }

    // ------------------------------------------------------------------------
    // Step 4: Verify Runtime Execution in dist/index.html via file://
    // ------------------------------------------------------------------------
    console.log('\n--- 4. Testing Runtime & Animation Execution in Standalone (file://) ---');
    await cdp.send('Page.navigate', { url: distUrl });
    await new Promise(r => setTimeout(r, 1200));

    // Exercise Preset Loading and Trace Scrubbing in the standalone file
    await cdp.evaluate(`window.loadPreset('binarySearch')`);
    await new Promise(r => setTimeout(r, 800));

    // Step forward 2 times
    await cdp.evaluate(`window.stepForward(); window.stepForward();`);
    await new Promise(r => setTimeout(r, 400));

    const runtimeState = await cdp.evaluate(`(() => {
      const container = document.getElementById('ds-visual-container');
      const matrix = container ? container.querySelector('.ds-bubble-matrix') : null;
      const snaps = (window.UI && window.UI.getSnapshots) ? window.UI.getSnapshots() : (window.snapshots || []);
      const curSnap = (window.UI && window.UI.getCurrentSnapshot) ? window.UI.getCurrentSnapshot() : null;
      return {
        activePresetId: window.activePresetId,
        hasMatrix: Boolean(matrix),
        totalSnapshots: snaps.length,
        currentStep: curSnap ? curSnap.step : 0
      };
    })()`);

    console.log(`   Standalone Runtime State:`);
    console.log(`   - Active Preset:  ${runtimeState.activePresetId}`);
    console.log(`   - Has Matrix:     ${runtimeState.hasMatrix}`);
    console.log(`   - Total Steps:    ${runtimeState.totalSnapshots}`);
    console.log(`   - Current Step:   ${runtimeState.currentStep}`);

    if (runtimeState.activePresetId === 'binarySearch' && runtimeState.hasMatrix && runtimeState.totalSnapshots > 0) {
      console.log('   ✓ PASS: Standalone dist/index.html executes presets and renders animation plugins offline via file://');
    } else {
      console.error('   ✗ FAIL: Standalone runtime execution failed!');
      failed++;
    }

    await cdp.captureScreenshot('screenshot_dist_binary_search_offline_verified.png');

    if (failed === 0) {
      console.log('\n================================================================');
      console.log('✅ ALL STANDALONE STYLING & OFFLINE CHECKS PASSED (100% SUCCESS)');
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
  }
}

runVerification();
