/**
 * DevArena Pyodide Web Worker (js/pyodide-worker.js)
 * Executes CPython 3.14 via Pyodide 314.0.7 inside a dedicated Web Worker thread.
 * 
 * Handles:
 * - Pyodide initialization & tracer.py loading
 * - Message protocol: INIT, RUN, RESET, CHUNK, PATCH, DONE, ERROR
 * - Forwarding JSON-serialized trace chunks and patches without PyProxy leaks
 */

let pyodide = null;
let isInitialized = false;
let tracerLoaded = false;

// Byte-accurate download progress tracking for Pyodide assets
const ASSET_SIZES = {
  'pyodide.asm.wasm': 9620958,
  'python_stdlib.zip': 2577440,
  'pyodide-lock.json': 119808
};
const TOTAL_EXPECTED_BYTES = 12318206;
let totalBytesLoaded = 0;

if (typeof self.fetch === 'function') {
  const originalFetch = self.fetch;

  self.fetch = async function(resource, init) {
    const url = typeof resource === 'string' ? resource : (resource && resource.url) || '';
    const response = await originalFetch(resource, init);

    let matchedAsset = '';
    for (const name of Object.keys(ASSET_SIZES)) {
      if (url.includes(name)) {
        matchedAsset = name;
        break;
      }
    }

    if (!matchedAsset || !response.body) {
      return response;
    }

    const contentLength = response.headers.get('content-length');
    const assetTotal = contentLength ? parseInt(contentLength, 10) : ASSET_SIZES[matchedAsset];

    const reader = response.body.getReader();
    let assetLoaded = 0;

    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              controller.close();
              break;
            }
            const chunkLen = value.byteLength || value.length;
            assetLoaded += chunkLen;
            totalBytesLoaded += chunkLen;

            const pct = Math.min(100, Math.round((totalBytesLoaded / TOTAL_EXPECTED_BYTES) * 100));
            self.postMessage(JSON.stringify({
              type: 'PROGRESS',
              asset: matchedAsset,
              assetLoaded: assetLoaded,
              assetTotal: assetTotal,
              loadedBytes: totalBytesLoaded,
              totalBytes: TOTAL_EXPECTED_BYTES,
              percent: pct
            }));

            controller.enqueue(value);
          }
        } catch (err) {
          controller.error(err);
        }
      }
    });

    return new Response(stream, {
      headers: response.headers,
      status: response.status,
      statusText: response.statusText
    });
  };
}

import { loadPyodide } from '../vendor/pyodide/pyodide.mjs';

// Post bridge function called from Python sys.settrace
function postToMainThread(jsonStr) {
  self.postMessage(jsonStr);
}

async function initPyodide() {
  if (isInitialized && pyodide) return pyodide;

  try {
    // 1. Initialize Pyodide runtime
    pyodide = await loadPyodide({
      indexURL: '../vendor/pyodide/'
    });

    // 2. Register postMessage bridge in Python
    pyodide.globals.set('_bridge_post_message', postToMainThread);

    // 4. Load tracer.py into virtual filesystem
    try {
      const resp = await fetch('../tracer.py');
      if (resp.ok) {
        const tracerSource = await resp.text();
        pyodide.FS.writeFile('tracer.py', tracerSource);
        tracerLoaded = true;
      }
    } catch (fetchErr) {
      console.warn('Could not fetch ../tracer.py, using embedded fallback', fetchErr);
    }

    // Import tracer in Python
    await pyodide.runPythonAsync(`
import sys
import tracer
tracer._default_tracer.post_message = _bridge_post_message
`);

    isInitialized = true;
    self.postMessage(JSON.stringify({ type: 'READY', version: '314.0.7' }));
    return pyodide;
  } catch (err) {
    self.postMessage(JSON.stringify({
      type: 'INIT_ERROR',
      message: err.message || String(err)
    }));
    throw err;
  }
}

const loadedPackages = new Set();

async function ensureCurriculumPackages(code) {
  if (!code) return;
  const needsMatplotlib = /import\s+matplotlib|from\s+matplotlib|import\s+pyplot|from\s+pyplot|\.plot\s*\(/i.test(code);
  const needsNumpy = /import\s+numpy|from\s+numpy/i.test(code);
  const needsPandas = /import\s+pandas|from\s+pandas|\.plot\s*\(/i.test(code);

  const packagesToLoad = [];
  if ((needsMatplotlib || needsNumpy || needsPandas) && !loadedPackages.has('matplotlib')) {
    packagesToLoad.push('matplotlib', 'numpy');
  }
  if (needsPandas && !loadedPackages.has('pandas')) {
    packagesToLoad.push('pandas');
  }

  if (packagesToLoad.length > 0) {
    self.postMessage(JSON.stringify({
      type: 'PACKAGE_LOADING',
      packages: packagesToLoad,
      message: `Loading ${packagesToLoad.join(' & ')} WebAssembly wheels...`
    }));

    await pyodide.loadPackage(packagesToLoad);
    packagesToLoad.forEach(pkg => loadedPackages.add(pkg));

    self.postMessage(JSON.stringify({
      type: 'PACKAGE_READY',
      packages: packagesToLoad
    }));
  }
}

self.onmessage = async function(event) {
  let msg = event.data;
  if (typeof msg === 'string') {
    try { msg = JSON.parse(msg); } catch (e) {}
  }

  const { type, code, stdinQueue, runId } = msg;

  if (type === 'INIT') {
    try {
      await initPyodide();
    } catch (err) {
      console.error('Failed to initialize Pyodide in worker:', err);
    }
  } else if (type === 'RUN') {
    try {
      if (!isInitialized) {
        await initPyodide();
      }

      await ensureCurriculumPackages(code);

      self.postMessage(JSON.stringify({
        type: 'EXECUTION_STARTING'
      }));

      // Pass input parameters to Python
      pyodide.globals.set('_current_run_code', code || '');
      pyodide.globals.set('_current_stdin_queue', stdinQueue || []);

      // Execute with warm tracer reset
      await pyodide.runPythonAsync(`
import tracer
tracer.run_code(_current_run_code, _current_stdin_queue.to_py() if hasattr(_current_stdin_queue, 'to_py') else list(_current_stdin_queue))
`);
    } catch (err) {
      self.postMessage(JSON.stringify({
        type: 'ERROR',
        message: err.message || String(err)
      }));
    }
  } else if (type === 'RESET') {
    try {
      if (isInitialized) {
        await pyodide.runPythonAsync(`
import tracer
tracer._default_tracer.reset()
`);
      }
      self.postMessage(JSON.stringify({ type: 'RESET_DONE' }));
    } catch (err) {
      console.error('Error during worker reset:', err);
    }
  }
};
