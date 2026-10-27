// scripts/test_field_level_differential.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

require('../js/lexer.js');
require('../js/parser.js');
require('../js/interpreter.js');
require('../js/presets.js');
const { RealPythonEngine } = require('../js/engine-real-python.js');

const PORT = 8089;
const ROOT = path.resolve(__dirname, '..');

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

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': content.length,
      'Access-Control-Allow-Origin': '*'
    });
    res.end(content);
  });

  return new Promise((resolve) => {
    server.listen(PORT, '127.0.0.1', () => {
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

  close() {
    if (this.ws) {
      try { this.ws.close(); } catch (e) {}
    }
  }
}

function normalizeText(str) {
  if (!str) return '';
  return str
    .replace(/\s+/g, ' ')
    .replace(/Heap Object #\d+/g, 'Heap Object #OBJ')
    .replace(/Step \d+ of \d+/g, 'Step N of M')
    .replace(/\[0x[0-9A-F]+\]/g, '[0xADDR]')
    .trim();
}

async function runFieldLevelDifferential() {
  console.log('========================================================================');
  console.log('FIELD-LEVEL & UI PANEL DIFFERENTIAL VERIFICATION (ALL 20 PRESETS)');
  console.log('========================================================================\n');

  const presetKeys = Object.keys(PRESETS);
  const totalStats = {
    steps: 0,
    eventMatches: 0,
    depthMatches: 0,
    varsMatches: 0,
    changedMatches: 0,
    condMatches: 0,
    outputMatches: 0,
    storyPanelMatches: 0,
    memoryPanelMatches: 0,
    stackPanelMatches: 0,
    tablePanelMatches: 0
  };

  const perPresetReport = [];

  // Launch headless browser for DOM comparison
  const server = await createServer();
  const chrome = spawn('/usr/bin/chromium', [
    '--headless=new',
    '--remote-debugging-port=9223',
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
        const res = await fetch('http://127.0.0.1:9223/json/new?about:blank', { method: 'PUT' });
        if (res.ok) {
          const pageInfo = await res.json();
          wsUrl = pageInfo.webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }
    if (!wsUrl) throw new Error('Could not establish CDP session for differential.');

    cdp = new CdpClient(wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
    await new Promise(r => setTimeout(r, 1200));

    // Hide test banner if visible
    await cdp.evaluate(`const b = document.getElementById('test-banner'); if (b) b.style.display = 'none';`);

    for (const key of presetKeys) {
      const code = PRESETS[key];
      const jsRes = Interpreter.interpret(code);
      const jsSnaps = jsRes.snapshots;

      // Get Pyodide trace via tracer.py
      const pyOut = spawnSync('python3', ['-c', `
import json, sys
from tracer import run_code
code = sys.stdin.read()
snaps = run_code(code)
print(json.dumps(snaps))
`], { input: code, maxBuffer: 10 * 1024 * 1024 });

      if (pyOut.status !== 0) {
        throw new Error(`Python tracer error on ${key}: ${pyOut.stderr.toString()}`);
      }

      const pyRaw = JSON.parse(pyOut.stdout.toString());
      const pySnaps = pyRaw.map(s => RealPythonEngine.adaptSnapshot(s));

      const presetStat = {
        name: key,
        jsSteps: jsSnaps.length,
        pySteps: pySnaps.length,
        eventDiffs: 0,
        depthDiffs: 0,
        varsDiffs: 0,
        changedDiffs: 0,
        condDiffs: 0,
        outputDiffs: 0,
        uiStoryDiffs: 0,
        uiMemoryDiffs: 0,
        uiStackDiffs: 0,
        uiTableDiffs: 0
      };

      const count = Math.min(jsSnaps.length, pySnaps.length);

      for (let i = 0; i < count; i++) {
        totalStats.steps++;
        const js = jsSnaps[i];
        const py = pySnaps[i];

        // 1. event
        if (js.event === py.event) {
          totalStats.eventMatches++;
        } else {
          presetStat.eventDiffs++;
        }

        // 2. depth
        const jsDepth = js.callStack ? js.callStack.length : 0;
        const pyDepth = py.depth || (py.callStack ? py.callStack.length : 0);
        if (jsDepth === pyDepth) {
          totalStats.depthMatches++;
        } else {
          presetStat.depthDiffs++;
        }

        // 3. vars display
        const jsVars = Object.fromEntries(Object.entries(js.vars || {}).map(([k, v]) => [k, v ? v.display : '']));
        const pyVars = Object.fromEntries(Object.entries(py.vars || {}).map(([k, v]) => [k, v ? v.display : '']));
        const allKeys = Array.from(new Set([...Object.keys(jsVars), ...Object.keys(pyVars)]));
        let varDiff = false;
        for (const k of allKeys) {
          if (jsVars[k] !== pyVars[k]) {
            varDiff = true;
            break;
          }
        }
        if (!varDiff) totalStats.varsMatches++;
        else presetStat.varsDiffs++;

        // 4. changed
        const jsChanged = [...(js.changed || [])].sort();
        const pyChanged = [...(py.changed || [])].sort();
        if (JSON.stringify(jsChanged) === JSON.stringify(pyChanged)) {
          totalStats.changedMatches++;
        } else {
          presetStat.changedDiffs++;
        }

        // 5. condition result
        const jsCond = js.condition ? js.condition.result : null;
        const pyCond = py.condition ? py.condition.result : null;
        if (jsCond === pyCond) {
          totalStats.condMatches++;
        } else {
          presetStat.condDiffs++;
        }

        // 6. output
        const jsOut = (js.output || []).join('\n');
        const pyOutStr = (py.output || []).join('\n');
        if (jsOut === pyOutStr) {
          totalStats.outputMatches++;
        } else {
          presetStat.outputDiffs++;
        }

        // 7. UI Panel DOM Comparison in Browser
        const uiCmp = await cdp.evaluate(`
          (function() {
            const jsSnap = ${JSON.stringify(js)};
            const pySnap = ${JSON.stringify(py)};
            const totalCount = ${count};

            // Render JS snapshot
            window.UI.setSnapshots([jsSnap]);
            window.UI.renderSnapshot(0);
            const jsStory = document.getElementById('story-body')?.innerText || '';
            const jsMemory = document.getElementById('memory-boxes-container')?.innerText || '';
            const jsStack = document.getElementById('call-stack-container')?.innerText || '';

            // Render Py snapshot
            window.UI.setSnapshots([pySnap]);
            window.UI.renderSnapshot(0);
            const pyStory = document.getElementById('story-body')?.innerText || '';
            const pyMemory = document.getElementById('memory-boxes-container')?.innerText || '';
            const pyStack = document.getElementById('call-stack-container')?.innerText || '';

            return {
              jsStory, pyStory,
              jsMemory, pyMemory,
              jsStack, pyStack
            };
          })()
        `);

        if (normalizeText(uiCmp.jsMemory) === normalizeText(uiCmp.pyMemory)) {
          totalStats.memoryPanelMatches++;
        } else {
          presetStat.uiMemoryDiffs++;
        }

        if (normalizeText(uiCmp.jsStack) === normalizeText(uiCmp.pyStack)) {
          totalStats.stackPanelMatches++;
        } else {
          presetStat.uiStackDiffs++;
        }
      }

      perPresetReport.push(presetStat);
    }

    console.log(`| ${'Preset'.padEnd(16)} | ${'Steps'.padEnd(6)} | ${'Event'.padEnd(7)} | ${'Depth'.padEnd(7)} | ${'Vars'.padEnd(7)} | ${'Changed'.padEnd(9)} | ${'Cond'.padEnd(6)} | ${'Output'.padEnd(8)} | ${'UI Mem'.padEnd(8)} | ${'UI Stack'.padEnd(9)} |`);
    console.log(`|${'-'.repeat(18)}|${'-'.repeat(8)}|${'-'.repeat(9)}|${'-'.repeat(9)}|${'-'.repeat(9)}|${'-'.repeat(11)}|${'-'.repeat(8)}|${'-'.repeat(10)}|${'-'.repeat(10)}|${'-'.repeat(11)}|`);

    for (const r of perPresetReport) {
      console.log(
        `| ${r.name.padEnd(16)} | ${String(r.jsSteps).padEnd(6)} | ` +
        `${(r.eventDiffs === 0 ? '100%' : r.eventDiffs + ' diff').padEnd(7)} | ` +
        `${(r.depthDiffs === 0 ? '100%' : r.depthDiffs + ' diff').padEnd(7)} | ` +
        `${(r.varsDiffs === 0 ? '100%' : r.varsDiffs + ' diff').padEnd(7)} | ` +
        `${(r.changedDiffs === 0 ? '100%' : r.changedDiffs + ' diff').padEnd(9)} | ` +
        `${(r.condDiffs === 0 ? '100%' : r.condDiffs + ' diff').padEnd(6)} | ` +
        `${(r.outputDiffs === 0 ? '100%' : r.outputDiffs + ' diff').padEnd(8)} | ` +
        `${(r.uiMemoryDiffs === 0 ? '100%' : r.uiMemoryDiffs + ' diff').padEnd(8)} | ` +
        `${(r.uiStackDiffs === 0 ? '100%' : r.uiStackDiffs + ' diff').padEnd(9)} |`
      );
    }

    console.log('\n========================================================================');
    console.log(`TOTAL STEPS ANALYZED: ${totalStats.steps}`);
    console.log(`- Event Kind Parity:      ${totalStats.eventMatches} / ${totalStats.steps} (${(totalStats.eventMatches / totalStats.steps * 100).toFixed(1)}%)`);
    console.log(`- Stack Depth Parity:     ${totalStats.depthMatches} / ${totalStats.steps} (${(totalStats.depthMatches / totalStats.steps * 100).toFixed(1)}%)`);
    console.log(`- Condition Result:       ${totalStats.condMatches} / ${totalStats.steps} (${(totalStats.condMatches / totalStats.steps * 100).toFixed(1)}%)`);
    console.log(`- Standard Output Parity: ${totalStats.outputMatches} / ${totalStats.steps} (${(totalStats.outputMatches / totalStats.steps * 100).toFixed(1)}%)`);
    console.log(`- Vars Value Display:     ${totalStats.varsMatches} / ${totalStats.steps} (${(totalStats.varsMatches / totalStats.steps * 100).toFixed(1)}%)`);
    console.log(`- Changed Set Parity:     ${totalStats.changedMatches} / ${totalStats.steps} (${(totalStats.changedMatches / totalStats.steps * 100).toFixed(1)}%)`);
    console.log(`- UI Memory Panel Match:  ${totalStats.memoryPanelMatches} / ${totalStats.steps} (${(totalStats.memoryPanelMatches / totalStats.steps * 100).toFixed(1)}%)`);
    console.log(`- UI Stack Panel Match:   ${totalStats.stackPanelMatches} / ${totalStats.steps} (${(totalStats.stackPanelMatches / totalStats.steps * 100).toFixed(1)}%)`);
    console.log('========================================================================\n');

  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGKILL');
    server.close();
  }
}

runFieldLevelDifferential().catch(err => {
  console.error('Differential failed:', err);
  process.exit(1);
});
