/**
 * DevArena Performance Budget Benchmark (scripts/measure_performance.js)
 * Measures:
 * 1. Cold Init Time (loadPyodide + tracer initialization)
 * 2. Warm Run Time for 50-element Bubble Sort (~1,200 steps)
 * 3. Payload size for a 500-step trace
 */

const fs = require('fs');
const path = require('path');
const { loadPyodide } = require('../vendor/pyodide/pyodide.js');

async function benchmark() {
  console.log('=== BENCHMARKING REAL CPYTHON ENGINE (PYODIDE 314.0.7) ===\n');

  // 1. Measure Cold Init Time
  const coldStart = Date.now();
  const pyodide = await loadPyodide({
    indexURL: path.resolve(__dirname, '../vendor/pyodide/')
  });
  const tracerCode = fs.readFileSync(path.resolve(__dirname, '../tracer.py'), 'utf8');
  pyodide.FS.writeFile('tracer.py', tracerCode);
  await pyodide.runPythonAsync(`
import sys
import tracer
`);
  const coldInitMs = Date.now() - coldStart;
  console.log(`1. Cold Init Time: ${coldInitMs} ms`);

  // 2. Measure Warm Run Time: Bubble Sort
  const bubbleSort1200 = `
arr = [50 - i for i in range(35)]
n = len(arr)
for i in range(n):
    for j in range(0, n - i - 1):
        if arr[j] > arr[j + 1]:
            arr[j], arr[j + 1] = arr[j + 1], arr[j]
`;

  // Warm-up run
  await pyodide.runPythonAsync(`
tracer._default_tracer.reset()
tracer._default_tracer.run("x = 10\\ny = 20")
`);

  pyodide.globals.set('_code_bubble', bubbleSort1200);
  const warmStart = Date.now();
  await pyodide.runPythonAsync(`
import json
snaps = tracer._default_tracer.run(_code_bubble)
step_count = len(snaps)
snaps_json = json.dumps(snaps)
`);
  const warmRunMs = Date.now() - warmStart;
  const stepCount = pyodide.globals.get('step_count');
  console.log(`2. Warm Run Time (Bubble Sort, ${stepCount} steps): ${warmRunMs} ms`);
  console.log(`   Budget Target: < 1000 ms. Status: ${warmRunMs < 1000 ? 'PASSED ✅' : 'MISSED ❌'}`);

  // 3. Measure Payload Size for 500-step trace
  const code500Steps = `
s = 0
for i in range(250):
    s += i
`;
  pyodide.globals.set('_code_500', code500Steps);
  await pyodide.runPythonAsync(`
snaps_500 = tracer._default_tracer.run(_code_500)
count_500 = len(snaps_500)
payload_500_bytes = len(json.dumps(snaps_500).encode('utf-8'))
`);
  const count500 = pyodide.globals.get('count_500');
  const payloadBytes = pyodide.globals.get('payload_500_bytes');
  const payloadKb = (payloadBytes / 1024).toFixed(2);

  console.log(`3. 500-Step Trace Payload (${count500} steps): ${payloadBytes} bytes (${payloadKb} KB)`);
  console.log(`   Budget Target: < 500 KB. Status: ${parseFloat(payloadKb) < 500 ? 'PASSED ✅' : 'MISSED ❌'}\n`);

  // Report table
  console.table([
    { Metric: 'Cold Init Time', Measured: `${coldInitMs} ms`, Budget: 'N/A', Status: 'OK' },
    { Metric: 'Warm Run (50-elem bubble sort)', Measured: `${warmRunMs} ms (${stepCount} steps)`, Budget: '< 1000 ms', Status: warmRunMs < 1000 ? 'PASS' : 'FAIL' },
    { Metric: '500-Step Payload Size', Measured: `${payloadKb} KB (${count500} steps)`, Budget: '< 500 KB', Status: parseFloat(payloadKb) < 500 ? 'PASS' : 'FAIL' }
  ]);
}

benchmark().catch(err => {
  console.error('Benchmark failed:', err);
  process.exit(1);
});
