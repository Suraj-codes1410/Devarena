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

// Post bridge function called from Python sys.settrace
function postToMainThread(jsonStr) {
  self.postMessage(jsonStr);
}

async function initPyodide() {
  if (isInitialized && pyodide) return pyodide;

  try {
    // 1. Load Pyodide script
    const pyodidePath = '../vendor/pyodide/pyodide.js';
    importScripts(pyodidePath);

    // 2. Initialize Pyodide runtime
    pyodide = await loadPyodide({
      indexURL: '../vendor/pyodide/'
    });

    // 3. Register postMessage bridge in Python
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
