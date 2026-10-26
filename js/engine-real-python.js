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

  // Active execution state
  let currentSnapshots = [];
  const pendingPatches = new Map(); // idx -> PatchData
  let activeCallbacks = null;

  const WATCHDOG_TIMEOUT_MS = 3000;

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
      currentSnapshots.push(...chunk);

      // Check if any pending patches match newly received snapshots
      for (let i = startIdx; i < currentSnapshots.length; i++) {
        if (pendingPatches.has(i)) {
          const patch = pendingPatches.get(i);
          Object.assign(currentSnapshots[i], patch);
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

      if (activeCallbacks && typeof activeCallbacks.onDone === 'function') {
        activeCallbacks.onDone({
          snapshots: currentSnapshots,
          status: msg.status || 'SUCCESS',
          totalSteps: msg.total_steps || currentSnapshots.length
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

    // Mark any uncompleted snapshots as incomplete
    currentSnapshots.forEach(s => {
      if (!s.vars || Object.keys(s.vars).length === 0) {
        s.incomplete = true;
        s.story = '⚠️ Execution timed out before this statement finished.';
      }
    });

    // Recreate worker in background for subsequent executions
    initWorker().catch(() => {});

    if (activeCallbacks && typeof activeCallbacks.onTimeout === 'function') {
      activeCallbacks.onTimeout({
        snapshots: currentSnapshots,
        message: 'Execution time limit exceeded (3.0 seconds). Program stopped to keep your browser responsive.',
        partial: true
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
    isAvailable: isAvailable
  };
})();

if (typeof window !== 'undefined') {
  window.RealPythonEngine = RealPythonEngine;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { RealPythonEngine };
}
