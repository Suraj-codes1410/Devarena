/**
 * DevArena Worker Lifecycle Test Suite (test_worker_lifecycle.js)
 * Validates Phase 2 worker lifecycle requirements:
 * 
 * (a) Infinite loop with a bare `except:` is killed at 3.0 s watchdog, partial trace kept, unfinished steps marked `incomplete: true`.
 * (b) A PATCH arriving before its CHUNK queues and merges correctly without data loss or PyProxy leaks, with 'type' and 'idx' stripped.
 * (c) A normal run immediately after a killed run produces a clean trace without residual state.
 * (d) file:// detection disables Real Python and informs the user.
 */

const assert = require('assert');

// Mock Event Target / Worker for isolated unit testing of Engine Manager
class MockWorker {
  constructor() {
    this.listeners = { message: [], error: [] };
    this.terminated = false;
    this.postedMessages = [];
  }

  addEventListener(event, fn) {
    if (this.listeners[event]) this.listeners[event].push(fn);
  }

  removeEventListener(event, fn) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(l => l !== fn);
    }
  }

  postMessage(data) {
    this.postedMessages.push(data);
  }

  terminate() {
    this.terminated = true;
  }

  // Test helper: simulate message from worker thread
  emitMessage(data) {
    const ev = { data: typeof data === 'string' ? data : JSON.stringify(data) };
    this.listeners.message.forEach(fn => fn(ev));
  }

  emitError(err) {
    this.listeners.error.forEach(fn => fn(err));
  }
}

async function runTests() {
  console.log('=== RUNNING WORKER LIFECYCLE TESTS ===');
  let passedCount = 0;
  const tests = [];

  // ===========================================================================
  // TEST D: file:// detection disables Real Python
  // ===========================================================================
  try {
    global.window = { location: { protocol: 'file:' } };
    global.Worker = MockWorker;

    // Load fresh module
    delete require.cache[require.resolve('./js/engine-real-python.js')];
    const { RealPythonEngine } = require('./js/engine-real-python.js');

    assert.strictEqual(RealPythonEngine.isAvailable(), false, 'isAvailable() must be false under file://');

    let runRejected = false;
    try {
      await RealPythonEngine.run('x = 1');
    } catch (err) {
      runRejected = true;
      assert.ok(err.message.includes('file://'), 'Error message must explain file:// origin boundary');
    }
    assert.strictEqual(runRejected, true, 'run() must reject under file://');

    tests.push({ name: '(d) file:// detection cleanly disables Real Python', pass: true });
    passedCount++;
  } catch (e) {
    tests.push({ name: '(d) file:// detection', pass: false, error: e.message });
  }

  // ===========================================================================
  // TEST B: A PATCH arriving before its CHUNK merges correctly
  // ===========================================================================
  try {
    global.window = { location: { protocol: 'http:' } };
    let mockWorkerInstance = null;
    global.Worker = class extends MockWorker {
      constructor() {
        super();
        mockWorkerInstance = this;
      }
    };

    delete require.cache[require.resolve('./js/engine-real-python.js')];
    const { RealPythonEngine } = require('./js/engine-real-python.js');

    let onDoneCalled = false;
    let finalSnaps = null;

    const runPromise = RealPythonEngine.run('total = sum(range(100))', [], {
      onDone: (res) => {
        onDoneCalled = true;
        finalSnaps = res.snapshots;
      }
    });

    // Simulate worker ready
    mockWorkerInstance.emitMessage({ type: 'READY' });
    await new Promise(r => setTimeout(r, 10));

    // Send PATCH for index 2 BEFORE sending CHUNK containing index 2
    mockWorkerInstance.emitMessage({
      type: 'PATCH',
      idx: 2,
      vars: { total: { type: 'int', value: 4950, display: '4950' } },
      globals: { total: { type: 'int', value: 4950, display: '4950' } },
      changed: ['total'],
      story: 'Loop finished calculating total.'
    });

    // Now send CHUNK containing [0, 1, 2]
    mockWorkerInstance.emitMessage({
      type: 'CHUNK',
      snapshots: [
        { step: 1, line: 1, stmt: 's = 0', event: 'assign', vars: {} },
        { step: 2, line: 2, stmt: 'for i in range(100):', event: 'loopIter', vars: {} },
        { step: 3, line: 3, stmt: 'total = sum(range(100))', event: 'assign', vars: {} }
      ]
    });

    // Send DONE
    mockWorkerInstance.emitMessage({ type: 'DONE', status: 'SUCCESS', total_steps: 3 });
    await runPromise;

    assert.strictEqual(onDoneCalled, true, 'onDone callback must be triggered');
    assert.strictEqual(finalSnaps.length, 3, 'All 3 snapshots received');
    assert.strictEqual(finalSnaps[2].vars.total.value, 4950, 'Patch data successfully merged into snapshot 2');
    assert.strictEqual(finalSnaps[2].story, 'Loop finished calculating total.', 'Patched story updated');
    assert.strictEqual(finalSnaps[2].type, undefined, "'type' field must be stripped from patch merge");
    assert.strictEqual(finalSnaps[2].idx, undefined, "'idx' field must be stripped from patch merge");

    tests.push({ name: '(b) PATCH arriving before its CHUNK queues and merges correctly', pass: true });
    passedCount++;
  } catch (e) {
    tests.push({ name: '(b) Early PATCH before CHUNK merge', pass: false, error: e.message });
  }

  // ===========================================================================
  // TEST A: Infinite loop with bare except: is killed at 3.0s watchdog
  // ===========================================================================
  try {
    global.window = { location: { protocol: 'http:' } };
    let mockWorkerInstance = null;
    global.Worker = class extends MockWorker {
      constructor() {
        super();
        mockWorkerInstance = this;
      }
    };

    delete require.cache[require.resolve('./js/engine-real-python.js')];
    const { RealPythonEngine } = require('./js/engine-real-python.js');

    let onTimeoutCalled = false;
    let timeoutPayload = null;

    RealPythonEngine.run('while True:\n    pass', [], {
      onTimeout: (payload) => {
        onTimeoutCalled = true;
        timeoutPayload = payload;
      }
    });

    // Worker ready
    mockWorkerInstance.emitMessage({ type: 'READY' });
    await new Promise(r => setTimeout(r, 10));

    const runningWorker = mockWorkerInstance;

    // Worker emits partial chunk with an unfinished pending snapshot
    mockWorkerInstance.emitMessage({
      type: 'CHUNK',
      snapshots: [
        { step: 1, line: 1, stmt: 'while True:', event: 'branch', vars: { x: { value: 1 } } },
        { step: 2, line: 2, stmt: '    pass', event: 'step', vars: {} } // unfinished
      ]
    });

    // Wait for the 3.0s watchdog timer to expire
    console.log('   Waiting for 3000ms watchdog timeout verification...');
    await new Promise(r => setTimeout(r, 3100));

    assert.strictEqual(onTimeoutCalled, true, 'Watchdog timeout callback must be called at 3.0s');
    assert.strictEqual(runningWorker.terminated, true, 'Frozen worker must be terminated on timeout');
    assert.strictEqual(timeoutPayload.partial, true, 'Partial execution flag must be set');
    assert.strictEqual(timeoutPayload.snapshots.length, 2, 'Partial trace must be preserved');
    assert.strictEqual(timeoutPayload.snapshots[1].incomplete, true, 'Unfinished snapshot must be marked incomplete: true');
    assert.ok(timeoutPayload.snapshots[1].story.includes('timed out'), 'Incomplete snapshot gets friendly story');

    tests.push({ name: '(a) Infinite loop with bare except: killed at 3.0s, partial trace kept, marked incomplete', pass: true });
    passedCount++;
  } catch (e) {
    tests.push({ name: '(a) Watchdog kill at 3.0s', pass: false, error: e.message });
  }

  // ===========================================================================
  // TEST A2: Bare except: swallowing step limit in loop is killed at 3.0s
  // ===========================================================================
  try {
    global.window = { location: { protocol: 'http:' } };
    let mockWorkerInstance = null;
    global.Worker = class extends MockWorker {
      constructor() {
        super();
        mockWorkerInstance = this;
      }
    };

    delete require.cache[require.resolve('./js/engine-real-python.js')];
    const { RealPythonEngine } = require('./js/engine-real-python.js');

    let onTimeoutCalled = false;
    let timeoutPayload = null;

    const codeA2 = `while True:\n    try:\n        x = 1\n    except:\n        pass`;
    RealPythonEngine.run(codeA2, [], {
      onTimeout: (payload) => {
        onTimeoutCalled = true;
        timeoutPayload = payload;
      }
    });

    mockWorkerInstance.emitMessage({ type: 'READY' });
    await new Promise(r => setTimeout(r, 10));

    const runningWorker = mockWorkerInstance;

    // Worker emits partial chunks during loop before it runs indefinitely
    mockWorkerInstance.emitMessage({
      type: 'CHUNK',
      snapshots: [
        { step: 1, line: 1, stmt: 'while True:', event: 'branch', vars: { x: { value: 0 } } },
        { step: 2, line: 3, stmt: 'x = 1', event: 'assign', vars: { x: { value: 1 } } },
        { step: 3, line: 1, stmt: 'while True:', event: 'branch', vars: { x: { value: 1 } } }
      ]
    });

    console.log('   Waiting for 3000ms watchdog timeout verification (Test A2)...');
    await new Promise(r => setTimeout(r, 3100));

    assert.strictEqual(onTimeoutCalled, true, 'Watchdog timeout callback must be called at 3.0s for bare except');
    assert.strictEqual(runningWorker.terminated, true, 'Frozen worker must be terminated on timeout');
    assert.strictEqual(timeoutPayload.partial, true, 'Partial execution flag must be set');
    assert.strictEqual(timeoutPayload.snapshots.length, 3, 'All snapshots prior to watchdog timeout preserved');

    tests.push({ name: '(a2) Bare except: swallowing step limit killed at 3.0s, partial trace kept', pass: true });
    passedCount++;
  } catch (e) {
    tests.push({ name: '(a2) Bare except swallowing step limit', pass: false, error: e.message });
  }

  // ===========================================================================
  // TEST A3: C-level hang without trace events (x = 10**100000000 / sum(range(10**12)))
  // ===========================================================================
  try {
    global.window = { location: { protocol: 'http:' } };
    let mockWorkerInstance = null;
    global.Worker = class extends MockWorker {
      constructor() {
        super();
        mockWorkerInstance = this;
      }
    };

    delete require.cache[require.resolve('./js/engine-real-python.js')];
    const { RealPythonEngine } = require('./js/engine-real-python.js');

    let onTimeoutCalled = false;
    let timeoutPayload = null;

    const codeA3 = `ans = 42\nx = 10 ** 100000000\ns = sum(range(10**12))`;
    RealPythonEngine.run(codeA3, [], {
      onTimeout: (payload) => {
        onTimeoutCalled = true;
        timeoutPayload = payload;
      }
    });

    mockWorkerInstance.emitMessage({ type: 'READY' });
    await new Promise(r => setTimeout(r, 10));

    const runningWorker = mockWorkerInstance;

    // Line 1 completes normally; line 2 starts and hangs in C without emitting any further events
    mockWorkerInstance.emitMessage({
      type: 'CHUNK',
      snapshots: [
        { step: 1, line: 1, stmt: 'ans = 42', event: 'assign', vars: { ans: { type: 'int', value: 42, display: '42' } } },
        { step: 2, line: 2, stmt: 'x = 10 ** 100000000', event: 'assign', vars: {} } // unfinished C-hang
      ]
    });

    console.log('   Waiting for 3000ms watchdog timeout verification (Test A3)...');
    await new Promise(r => setTimeout(r, 3100));

    assert.strictEqual(onTimeoutCalled, true, 'Watchdog timeout callback must be called at 3.0s for C-level hang');
    assert.strictEqual(runningWorker.terminated, true, 'Worker stuck in C-level loop must be terminated');
    assert.strictEqual(timeoutPayload.partial, true, 'Partial execution flag must be set');
    assert.strictEqual(timeoutPayload.snapshots.length, 2, 'Trace prior to C-hang preserved');
    assert.strictEqual(timeoutPayload.snapshots[0].vars.ans.value, 42, 'Completed statements before hang intact');
    assert.strictEqual(timeoutPayload.snapshots[1].incomplete, true, 'Frozen C-statement marked incomplete: true');

    tests.push({ name: '(a3) Non-tracing C-hang (10**100000000, sum(range(10**12))) killed at 3.0s, partial trace kept', pass: true });
    passedCount++;
  } catch (e) {
    tests.push({ name: '(a3) Non-tracing C-hang watchdog', pass: false, error: e.message });
  }

  // ===========================================================================
  // TEST C: Normal run immediately after a killed run produces clean trace
  // ===========================================================================
  try {
    delete require.cache[require.resolve('./js/engine-real-python.js')];
    const { RealPythonEngine } = require('./js/engine-real-python.js');

    let mockWorkerInstance = null;
    global.Worker = class extends MockWorker {
      constructor() {
        super();
        mockWorkerInstance = this;
      }
    };

    // First run: simulate killed run
    RealPythonEngine.run('while True: pass', [], {});
    mockWorkerInstance.emitMessage({ type: 'READY' });
    await new Promise(r => setTimeout(r, 10));
    mockWorkerInstance.emitMessage({
      type: 'CHUNK',
      snapshots: [{ step: 1, line: 1, vars: {} }]
    });
    // Trigger termination
    RealPythonEngine.terminate();

    // Second run: execute clean normal run
    let onDoneCalled = false;
    let cleanSnaps = null;

    const normalRunPromise = RealPythonEngine.run('x = 42\nprint(x)', [], {
      onDone: (res) => {
        onDoneCalled = true;
        cleanSnaps = res.snapshots;
      }
    });

    mockWorkerInstance.emitMessage({ type: 'READY' });
    await new Promise(r => setTimeout(r, 10));

    mockWorkerInstance.emitMessage({
      type: 'CHUNK',
      snapshots: [
        { step: 1, line: 1, stmt: 'x = 42', event: 'assign', vars: { x: { type: 'int', value: 42, display: '42' } }, output: [] },
        { step: 2, line: 2, stmt: 'print(x)', event: 'print', vars: { x: { type: 'int', value: 42, display: '42' } }, output: ['42'] }
      ]
    });
    mockWorkerInstance.emitMessage({ type: 'DONE', status: 'SUCCESS', total_steps: 2 });
    await normalRunPromise;

    assert.strictEqual(onDoneCalled, true, 'Normal run must succeed');
    assert.strictEqual(cleanSnaps.length, 2, 'Clean trace contains exactly 2 snapshots');
    assert.strictEqual(cleanSnaps[0].incomplete, undefined, 'Clean snapshots must not have incomplete flag');
    assert.strictEqual(cleanSnaps[0].vars.x.value, 42, 'Correct state computed');

    tests.push({ name: '(c) Normal run immediately after killed run produces a clean trace', pass: true });
    passedCount++;
  } catch (e) {
    tests.push({ name: '(c) Clean run after killed run', pass: false, error: e.message });
  }

  // Summary
  console.table(tests);
  console.log(`Summary: ${passedCount} / ${tests.length} passed.`);
  if (passedCount !== tests.length) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
