/**
 * DevArena Real CPython Engine Manager (js/engine-real-python.js)
 * Manages the Pyodide Web Worker lifecycle, watchdog timers, message protocol,
 * and chunked streaming with patch merging.
 * 
 * Target: Pyodide 314.0.7 (CPython 3.14)
 */

const RealPythonEngine = (function() {
  let worker = null;
  let status = 'uninitialized'; // 'uninitialized' | 'loading' | 'ready' | 'running' | 'error' | 'unavailable'
  let watchdogTimer = null;
  let currentRunId = 0;
  let initPromise = null;
  let runStartTime = 0;

  // Active execution state
  let currentSnapshots = [];
  const pendingPatches = new Map(); // idx -> PatchData
  let activeCallbacks = null;

  const WATCHDOG_TIMEOUT_MS = 3000;

  /**
   * Snapshot Adapter: maps CPython tracer output to the DevArena UI contract.
   * - Rebuilds module-level globals from vars when depth === 0
   * - Adapts callStack frames (frame.fn <-> frame.name)
   * - Handles incomplete steps and safe defaults
   */
  function adaptSnapshot(snap) {
    if (!snap) return snap;

    // 1. Rebuild module-level globals from vars when depth == 0
    const depth = (snap.callStack && snap.callStack.length) || snap.depth || 0;
    if (depth === 0) {
      if (!snap.globals || Object.keys(snap.globals).length === 0) {
        snap.globals = Object.assign({}, snap.vars || {});
      }
    } else {
      snap.globals = snap.globals || {};
    }

    snap.vars = snap.vars || {};
    snap.changed = snap.changed || [];
    snap.output = snap.output || [];
    snap.condition = snap.condition !== undefined ? snap.condition : null;
    snap.iteration = snap.iteration !== undefined ? snap.iteration : null;
    snap.bytecode = snap.bytecode || [];
    snap.evalStack = snap.evalStack || [];
    snap.story = snap.story || '';
    snap.explanation = snap.explanation || '';
    snap.stmt = snap.stmt || '';

    // 2. Map CallStack model: ensure frame.fn is populated for UI
    if (Array.isArray(snap.callStack)) {
      snap.callStack.forEach(frame => {
        if (!frame.fn && frame.name) frame.fn = frame.name;
        if (!frame.name && frame.fn) frame.name = frame.fn;
        frame.args = frame.args || {};
        frame.locals = frame.locals || {};
      });
    } else {
      snap.callStack = [];
    }

    // 3. Incomplete step handling
    if (snap.incomplete) {
      snap.incomplete = true;
      if (!snap.story) {
        snap.story = '⚠️ Execution timed out before this statement finished.';
      }
    }

    return snap;
  }

  function isAvailable() {
    // Web Workers and WASM fetching are blocked under file:// in Chrome/Edge
    if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
      return false;
    }
    return typeof Worker !== 'undefined';
  }

  function getStatus() {
    return status;
  }

  function initWorker() {
    if (!isAvailable()) {
      status = 'unavailable';
      return Promise.reject(new Error('Real Python requires an HTTP/HTTPS origin (unavailable under direct file://).'));
    }

    if (worker && (status === 'ready' || status === 'running')) {
      return Promise.resolve();
    }

    if (initPromise) {
      return initPromise;
    }

    status = 'loading';

    initPromise = new Promise((resolve, reject) => {
      try {
        if (worker) {
          try { worker.terminate(); } catch (e) {}
        }

        worker = new Worker('js/pyodide-worker.js', { type: 'module' });

        const onInitMessage = function(event) {
          let msg = event.data;
          if (typeof msg === 'string') {
            try { msg = JSON.parse(msg); } catch (e) {}
          }

          if (msg.type === 'READY') {
            status = 'ready';
            initPromise = null;
            worker.removeEventListener('message', onInitMessage);
            worker.addEventListener('message', handleWorkerMessage);
            resolve();
          } else if (msg.type === 'INIT_ERROR') {
            status = 'error';
            initPromise = null;
            worker.removeEventListener('message', onInitMessage);
            reject(new Error(msg.message || 'Failed to initialize Pyodide worker.'));
          }
        };

        worker.addEventListener('message', onInitMessage);
        worker.addEventListener('error', function(err) {
          status = 'error';
          initPromise = null;
          reject(err);
        });

        worker.postMessage({ type: 'INIT' });
      } catch (err) {
        status = 'error';
        initPromise = null;
        reject(err);
      }
    });

    return initPromise;
  }

  function handleWorkerMessage(event) {
    let msg = event.data;
    if (typeof msg === 'string') {
      try { msg = JSON.parse(msg); } catch (e) {}
    }

    if (!msg || !msg.type) return;

    if (msg.type === 'CHUNK') {
      const chunk = msg.snapshots || [];
      const startIdx = currentSnapshots.length;
      chunk.forEach(s => adaptSnapshot(s));
      currentSnapshots.push(...chunk);

      // Check if any pending patches match newly received snapshots
      for (let i = startIdx; i < currentSnapshots.length; i++) {
        if (pendingPatches.has(i)) {
          const patch = pendingPatches.get(i);
          Object.assign(currentSnapshots[i], patch);
          adaptSnapshot(currentSnapshots[i]);
          pendingPatches.delete(i);
        }
      }

      if (activeCallbacks && typeof activeCallbacks.onChunk === 'function') {
        activeCallbacks.onChunk(chunk, currentSnapshots);
      }
    } else if (msg.type === 'PATCH') {
      // Requirement 5: Strip 'type' and 'idx' before merging into snapshot
      const patchData = Object.assign({}, msg);
      delete patchData.type;
      delete patchData.idx;

      if (msg.idx !== undefined && currentSnapshots[msg.idx]) {
        Object.assign(currentSnapshots[msg.idx], patchData);
        adaptSnapshot(currentSnapshots[msg.idx]);
      } else if (msg.idx !== undefined) {
        // Queue patch until chunk containing this index arrives
        pendingPatches.set(msg.idx, patchData);
      }

      if (activeCallbacks && typeof activeCallbacks.onPatch === 'function') {
        activeCallbacks.onPatch(msg.idx, patchData);
      }
    } else if (msg.type === 'DONE') {
      clearWatchdog();
      status = 'ready';

      // Process any remaining pending patches
      for (const [idx, patch] of pendingPatches.entries()) {
        if (currentSnapshots[idx]) {
          Object.assign(currentSnapshots[idx], patch);
        }
      }
      pendingPatches.clear();
      currentSnapshots.forEach(s => adaptSnapshot(s));

      const elapsed = runStartTime > 0 ? (performance.now() - runStartTime) : 0;
      if (activeCallbacks && typeof activeCallbacks.onDone === 'function') {
        activeCallbacks.onDone({
          snapshots: currentSnapshots,
          status: msg.status || 'SUCCESS',
          totalSteps: msg.total_steps || currentSnapshots.length,
          executionDurationMs: elapsed
        });
      }
    } else if (msg.type === 'ERROR') {
      clearWatchdog();
      status = 'ready';

      if (activeCallbacks && typeof activeCallbacks.onError === 'function') {
        activeCallbacks.onError(new Error(msg.message || 'Worker runtime error.'));
      }
    }
  }

  function clearWatchdog() {
    if (watchdogTimer) {
      clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }
  }

  function handleWatchdogTimeout() {
    clearWatchdog();

    // Terminate the frozen worker immediately
    if (worker) {
      try { worker.terminate(); } catch (e) {}
      worker = null;
    }

    status = 'uninitialized';
    initPromise = null;

    // Mark any uncompleted snapshots as incomplete and adapt
    currentSnapshots.forEach(s => {
      if (!s.vars || Object.keys(s.vars).length === 0) {
        s.incomplete = true;
        s.story = '⚠️ Execution timed out before this statement finished.';
      }
      adaptSnapshot(s);
    });

    // Recreate worker in background for subsequent executions
    initWorker().catch(() => {});

    const elapsed = runStartTime > 0 ? (performance.now() - runStartTime) : WATCHDOG_TIMEOUT_MS;
    if (activeCallbacks && typeof activeCallbacks.onTimeout === 'function') {
      activeCallbacks.onTimeout({
        snapshots: currentSnapshots,
        message: 'Execution time limit exceeded (3.0 seconds). Program stopped to keep your browser responsive.',
        partial: true,
        executionDurationMs: elapsed
      });
    }
  }

  function run(code, stdinQueue = [], callbacks = {}) {
    currentRunId++;
    clearWatchdog();

    currentSnapshots = [];
    pendingPatches.clear();
    activeCallbacks = callbacks;

    if (!isAvailable()) {
      return Promise.reject(new Error('Real Python is not available on direct file:// links.'));
    }

    return initWorker().then(() => {
      status = 'running';
      runStartTime = performance.now();

      // Arm 3.0-second watchdog timer (or configurable timeoutMs for test harness)
      const timeoutDuration = (callbacks && callbacks.timeoutMs) ? callbacks.timeoutMs : WATCHDOG_TIMEOUT_MS;
      watchdogTimer = setTimeout(handleWatchdogTimeout, timeoutDuration);

      // Post execution command to worker
      worker.postMessage({
        type: 'RUN',
        code: code,
        stdinQueue: stdinQueue,
        runId: currentRunId
      });
    });
  }

  function terminate() {
    clearWatchdog();
    if (worker) {
      try { worker.terminate(); } catch (e) {}
      worker = null;
    }
    initPromise = null;
    status = 'uninitialized';
  }

  function reset() {
    if (worker && status === 'ready') {
      worker.postMessage({ type: 'RESET' });
    }
  }

  return {
    init: initWorker,
    initWorker: initWorker,
    run: run,
    terminate: terminate,
    reset: reset,
    getStatus: getStatus,
    isAvailable: isAvailable,
    adaptSnapshot: adaptSnapshot
  };
})();

if (typeof window !== 'undefined') {
  window.RealPythonEngine = RealPythonEngine;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { RealPythonEngine };
}
