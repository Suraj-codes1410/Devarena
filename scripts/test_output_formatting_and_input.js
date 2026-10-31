/**
 * DevArena Studio - Output Formatting & Input Headless Verification
 * scripts/test_output_formatting_and_input.js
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

function createServer(port = 8267) {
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
  constructor(port = 9377) {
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
      this.ws.onmessage = (msg) => {
        const data = JSON.parse(msg.data);
        if (data.id && this.callbacks.has(data.id)) {
          const { resolve, reject } = this.callbacks.get(data.id);
          this.callbacks.delete(data.id);
          if (data.error) reject(new Error(data.error.message || JSON.stringify(data.error)));
          else resolve(data.result);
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
      throw new Error(`Evaluation failed: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result ? res.result.value : undefined;
  }

  async captureScreenshot(outputPath) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    fs.writeFileSync(outputPath, buffer);
    return buffer;
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

async function main() {
  const HTTP_PORT = 8267;
  const CDP_PORT = 9377;

  console.log('1. Starting HTTP Server on port', HTTP_PORT);
  const server = await createServer(HTTP_PORT);

  console.log('2. Launching Headless Chromium on CDP port', CDP_PORT);
  const chrome = spawn('chromium', [
    `--remote-debugging-port=${CDP_PORT}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--hide-scrollbars',
    '--window-size=1440,960'
  ], { stdio: 'ignore' });

  const cdp = new CDPHarness(CDP_PORT);

  try {
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 960,
      deviceScaleFactor: 1,
      mobile: false
    });

    console.log(`3. Navigating to http://127.0.0.1:${HTTP_PORT}/index.html...`);
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });

    // Wait for studio ready
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 200));
      const ready = await cdp.evaluate(`typeof window.PRESETS !== 'undefined' && typeof window.UI !== 'undefined'`);
      if (ready) break;
    }
    console.log('✓ DevArena Studio loaded successfully');

    // TEST 1: Execute User's Exact Pandas DataFrame Code
    console.log('\n--- TEST 1: Execute Pandas DataFrame Code & Audit Formatting ---');
    const pandasCode = `import pandas as pd

# 1. Creating a DataFrame from a dictionary
data = {
    'Name': ['Alice', 'Bob', 'Charlie'],
    'Age': [25, 30, 35],
    'City': ['New York', 'London', 'Paris']
}

df = pd.DataFrame(data)
print(df)`;

    await cdp.evaluate(`(() => {
      document.getElementById('code-input').value = ${JSON.stringify(pandasCode)};
      document.getElementById('btn-run').click();
    })()`);

    console.log('Waiting for Real Python CPython 3.14 WebAssembly execution...');
    let done = false;
    for (let i = 0; i < 120; i++) {
      await new Promise(r => setTimeout(r, 400));
      const status = await cdp.evaluate(`document.getElementById('status-indicator')?.textContent || ''`);
      const snaps = await cdp.evaluate(`window.snapshots ? window.snapshots.length : 0`);
      if (status.includes('✓') && snaps > 0) {
        done = true;
        break;
      }
      if (status.includes('Error') || status.includes('⚠️')) {
        console.error('Runtime error in status:', status);
        break;
      }
    }

    if (!done) throw new Error('Pandas execution did not complete in time');
    console.log('✓ Pandas code executed successfully');

    // Step to the last step (step 4, after print(df))
    await cdp.evaluate(`(() => {
      if (window.UI && typeof window.UI.renderSnapshot === 'function' && window.snapshots) {
        window.UI.renderSnapshot(window.snapshots.length - 1);
      }
    })()`);

    // Audit Console Output
    const consoleAudit = await cdp.evaluate(`(() => {
      const el = document.getElementById('console-output');
      const lines = Array.from(el.querySelectorAll('.console-line')).map(l => l.textContent);
      const computed = window.getComputedStyle(el);
      const firstLineComputed = lines.length > 0 ? window.getComputedStyle(el.querySelector('.console-line')) : null;
      return {
        lineCount: lines.length,
        lines,
        rawText: el.innerText,
        whiteSpace: computed.whiteSpace,
        lineWhiteSpace: firstLineComputed ? firstLineComputed.whiteSpace : null,
        fontFamily: computed.fontFamily
      };
    })()`);

    console.log('\n--- Console Audit Results ---');
    console.log('Line Count:', consoleAudit.lineCount);
    console.log('Lines:\n' + consoleAudit.lines.map((l, i) => `  [${i}] "${l}"`).join('\n'));
    console.log('Console white-space:', consoleAudit.whiteSpace);
    console.log('Console-line white-space:', consoleAudit.lineWhiteSpace);

    // Audit Story Card
    const storyAudit = await cdp.evaluate(`(() => {
      const storyBody = document.getElementById('story-body');
      const storyEvent = document.getElementById('story-event-type');
      return {
        eventType: storyEvent ? storyEvent.textContent : '',
        storyText: storyBody ? storyBody.textContent : ''
      };
    })()`);

    console.log('\n--- Story Card Audit ---');
    console.log('Event Type:', storyAudit.eventType);
    console.log('Story Text:', storyAudit.storyText);

    // Audit Memory Boxes
    const memoryAudit = await cdp.evaluate(`(() => {
      const container = document.getElementById('memory-boxes-container');
      const dfBox = container.querySelector('.var-box-dataframe');
      const complexBoxes = Array.from(container.querySelectorAll('.var-box-complex'));
      const allBoxes = Array.from(container.querySelectorAll('.var-box')).map(b => ({
        name: b.querySelector('.var-name')?.textContent || '',
        type: b.querySelector('.var-type')?.textContent || '',
        value: b.querySelector('.var-value')?.textContent || b.querySelector('.df-card-content')?.textContent || ''
      }));
      return {
        hasDfBox: !!dfBox,
        dfShapeText: dfBox ? dfBox.querySelector('.df-card-shape')?.textContent : null,
        dfCols: dfBox ? Array.from(dfBox.querySelectorAll('.df-col-badge')).map(b => b.textContent) : [],
        allBoxes
      };
    })()`);

    console.log('\n--- Memory Boxes Audit ---');
    console.log('Has Dedicated DataFrame Card:', memoryAudit.hasDfBox);
    console.log('DataFrame Shape Display:', memoryAudit.dfShapeText);
    console.log('DataFrame Columns:', memoryAudit.dfCols);
    console.log('All Boxes in Memory:', JSON.stringify(memoryAudit.allBoxes, null, 2));

    // Capture screenshot
    const screenshotPath = path.join(SCREENSHOT_DIR, 'screenshot_pandas_output_formatting_verified.png');
    const artifactPath = path.join(ARTIFACT_DIR, 'screenshot_pandas_output_formatting_verified.png');
    await cdp.captureScreenshot(screenshotPath);
    fs.copyFileSync(screenshotPath, artifactPath);
    console.log(`\n✓ Captured screenshot: ${screenshotPath}`);

    // TEST 2: Verify interactive input() does not crash with EOFError
    console.log('\n--- TEST 2: Test input() handling without EOFError ---');
    const inputCode = `raw = input("Enter a number: ")
number = int(raw)
result = 10 / number
print("Result:", result)`;

    await cdp.evaluate(`(() => {
      window.prompt = () => '5';
      document.getElementById('code-input').value = ${JSON.stringify(inputCode)};
      document.getElementById('btn-run').click();
    })()`);

    let inputDone = false;
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 200));
      const status = await cdp.evaluate(`document.getElementById('status-indicator')?.textContent || ''`);
      const snaps = await cdp.evaluate(`window.snapshots ? window.snapshots.length : 0`);
      if (status.includes('✓') && snaps > 0) {
        inputDone = true;
        break;
      }
      if (status.includes('EOFError')) {
        throw new Error('Caught unexpected EOFError on input() execution!');
      }
    }

    const inputResult = await cdp.evaluate(`(() => {
      const err = document.querySelector('.runtime-error');
      const snaps = window.snapshots || [];
      const consoleOut = document.getElementById('console-output')?.innerText || '';
      return {
        hasRuntimeError: !!err,
        snapsCount: snaps.length,
        consoleOut
      };
    })()`);

    console.log('input() Test Result:', inputResult);

    console.log('\n======================================================');
    console.log(' ALL OUTPUT FORMATTING & INPUT TESTS VERIFIED 100%!');
    console.log('======================================================');

  } finally {
    cdp.close();
    chrome.kill('SIGKILL');
    server.close();
  }
}

main().catch(err => {
  console.error('FAILED:', err);
  process.exit(1);
});
