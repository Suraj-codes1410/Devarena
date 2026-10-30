/* ==========================================================================
       MODULE 9: GOLDEN TRACE TESTS RUNNER (?test=1)
       ========================================================================== */
    const GoldenTestRunner = (function() {
      function runTests() {
        const banner = document.getElementById('test-banner');
        const resultsEl = document.getElementById('test-banner-results');
        banner.style.display = 'flex';

        const _Interpreter = (typeof Interpreter !== 'undefined') ? Interpreter : ((typeof window !== 'undefined' && window.Interpreter) ? window.Interpreter : (typeof global !== 'undefined' ? global.Interpreter : null));
        const _PRESETS = (typeof PRESETS !== 'undefined') ? PRESETS : ((typeof window !== 'undefined' && window.PRESETS) ? window.PRESETS : (typeof global !== 'undefined' ? global.PRESETS : null));
        const tests = [];
        console.log('=== RUNNING CBSE DEV-ARENA GOLDEN TRACE TESTS ===');

        try {
          const res1 = _Interpreter.interpret(_PRESETS.baseTax);
          const last1 = res1.snapshots[res1.snapshots.length - 1];
          const finalPrice = last1.vars.final_price ? last1.vars.final_price.value : null;
          tests.push({ name: '1. Base/tax/discount (final_price=110)', pass: finalPrice === 110 });
        } catch(e) { tests.push({ name: '1. Base/tax/discount', pass: false, err: e.message }); }

        try {
          const codeLoop = 'total_sum = 0\nfor i in range(1, 4):\n    total_sum += i\nprint(total_sum)';
          const res2 = _Interpreter.interpret(codeLoop);
          const last2 = res2.snapshots[res2.snapshots.length - 1];
          const totalSum = last2.vars.total_sum ? last2.vars.total_sum.value : null;
          const hasIter = res2.snapshots.some(s => s.iteration === 2);
          tests.push({ name: '2. For loop range(1, 4) sum=6 with iterations', pass: totalSum === 6 && hasIter });
        } catch(e) { tests.push({ name: '2. For loop range', pass: false, err: e.message }); }

        try {
          const res3 = _Interpreter.interpret(_PRESETS.ifElse);
          const last3 = res3.snapshots[res3.snapshots.length - 1];
          const grade = last3.vars.grade ? last3.vars.grade.value : null;
          tests.push({ name: '3. If/elif/else branch selection (grade="B")', pass: grade === 'B' });
        } catch(e) { tests.push({ name: '3. If/elif/else', pass: false, err: e.message }); }

        try {
          const res4 = _Interpreter.interpret(_PRESETS.recursion);
          const last4 = res4.snapshots[res4.snapshots.length - 1];
          const ans = last4.vars.ans ? last4.vars.ans.value : null;
          const maxDepth = Math.max(...res4.snapshots.map(s => s.callStack.length));
          tests.push({ name: '4. Recursion fact(4)=24 with call stack depth >= 4', pass: ans === 24 && maxDepth >= 4 });
        } catch(e) { tests.push({ name: '4. Recursion fact(4)', pass: false, err: e.message }); }

        try {
          const codeInf = 'x = 0\nwhile True:\n    x += 1';
          const res5 = _Interpreter.interpret(codeInf);
          const last5 = res5.snapshots[res5.snapshots.length - 1];
          tests.push({ name: '5. Infinite loop hits 2000 safety threshold', pass: res5.snapshots.length >= 2000 && last5.story.includes('2000') });
        } catch(e) { tests.push({ name: '5. Infinite loop cap', pass: false, err: e.message }); }

        try {
          const codeDiv = 'x = 100 / 0';
          const res6 = _Interpreter.interpret(codeDiv);
          tests.push({ name: '6. ZeroDivisionError produces friendly error', pass: res6.snapshots.some(s => s.event === 'error' && s.story.includes('division by zero')) });
        } catch(e) { tests.push({ name: '6. ZeroDivisionError', pass: false, err: e.message }); }

        try {
          const codeName = 'y = unknown_var + 10';
          const res7 = _Interpreter.interpret(codeName);
          tests.push({ name: '7. NameError catches undefined variables', pass: res7.snapshots.some(s => s.event === 'error' && s.story.includes('not defined')) });
        } catch(e) { tests.push({ name: '7. NameError', pass: false, err: e.message }); }

        try {
          const res8 = _Interpreter.interpret(_PRESETS.aliasing);
          const last8 = res8.snapshots[res8.snapshots.length - 1];
          tests.push({ name: '8. List aliasing verification (a and b share heap ID)', pass: last8.vars.a.id === last8.vars.b.id && last8.vars.a.value.length === 3 });
        } catch(e) { tests.push({ name: '8. List Aliasing', pass: false, err: e.message }); }

        try {
          const res9 = _Interpreter.interpret(_PRESETS.binarySearch);
          const last9 = res9.snapshots[res9.snapshots.length - 1];
          const found = last9.vars.found ? last9.vars.found.value : false;
          const mid = last9.vars.mid ? last9.vars.mid.value : null;
          tests.push({ name: '9. Binary Search algorithm finds target at index 3', pass: found === true && mid === 3 });
        } catch(e) { tests.push({ name: '9. Binary Search', pass: false, err: e.message }); }

        try {
          const res10 = _Interpreter.interpret(_PRESETS.stackDS);
          const last10 = res10.snapshots[res10.snapshots.length - 1];
          const popped = last10.vars.popped ? last10.vars.popped.value : null;
          const stackLen = last10.vars.stack ? last10.vars.stack.value.length : 0;
          tests.push({ name: '10. Stack (LIFO) push/pop/peek operations (popped=30, len=2)', pass: popped === 30 && stackLen === 2 });
        } catch(e) { tests.push({ name: '10. Stack LIFO', pass: false, err: e.message }); }

        try {
          const res11 = _Interpreter.interpret(_PRESETS.bubbleSort);
          const last11 = res11.snapshots[res11.snapshots.length - 1];
          const sortedVals = last11.vars.arr ? last11.vars.arr.value.map(v => v.value) : [];
          const expected = [-34, -11, 2, 6, 18, 32, 68];
          const matches = sortedVals.length === expected.length && sortedVals.every((val, idx) => val === expected[idx]);
          tests.push({ name: '11. Bubble Sort sorts [18, 32, -11, 6, 68, 2, -34] -> [-34, -11, 2, 6, 18, 32, 68]', pass: matches });
        } catch(e) { tests.push({ name: '11. Bubble Sort', pass: false, err: e.message }); }

        try {
          const codeBFS = `graph = { 0: [1, 2, 3], 1: [4, 5], 2: [6], 3: [7], 4: [], 5: [], 6: [], 7: [] }
visited = []
queue = [0]
while len(queue) > 0:
    node = queue.pop(0)
    if node not in visited:
        visited.append(node)
        for neighbor in graph[node]:
            queue.append(neighbor)
`;
          const res12 = _Interpreter.interpret(codeBFS);
          const last12 = res12.snapshots[res12.snapshots.length - 1];
          const bfsOrder = last12.vars.visited ? last12.vars.visited.value.map(v => String(v.value)) : [];
          const expectedBFS = ['0', '1', '2', '3', '4', '5', '6', '7'];
          const matches = bfsOrder.length === expectedBFS.length && bfsOrder.every((val, idx) => val === expectedBFS[idx]);
          tests.push({ name: '12. Graph BFS level-order traversal visits [0, 1, 2, 3, 4, 5, 6, 7]', pass: matches });
        } catch(e) { tests.push({ name: '12. Graph BFS', pass: false, err: e.message }); }

        try {
          const codeDFS = `graph = { 0: [1, 2, 3], 1: [4, 5], 2: [6], 3: [7], 4: [], 5: [], 6: [], 7: [] }
visited = []
def dfs(node):
    if node not in visited:
        visited.append(node)
        for neighbor in graph[node]:
            dfs(neighbor)
dfs(0)
`;
          const res13 = _Interpreter.interpret(codeDFS);
          const last13 = res13.snapshots[res13.snapshots.length - 1];
          const dfsOrder = last13.vars.visited ? last13.vars.visited.value.map(v => String(v.value)) : [];
          const expectedDFS = ['0', '1', '4', '5', '2', '6', '3', '7'];
          const matches = dfsOrder.length === expectedDFS.length && dfsOrder.every((val, idx) => val === expectedDFS[idx]);
          tests.push({ name: '13. Graph DFS depth-first traversal visits [0, 1, 4, 5, 2, 6, 3, 7]', pass: matches });
        } catch(e) { tests.push({ name: '13. Graph DFS', pass: false, err: e.message }); }

        try {
          const res14 = _Interpreter.interpret(_PRESETS.selectionSort);
          const last14 = res14.snapshots[res14.snapshots.length - 1];
          const sortedVals14 = last14.vars.arr ? last14.vars.arr.value.map(v => v.value) : [];
          const expected14 = [11, 12, 22, 25, 64];
          const matches14 = sortedVals14.length === expected14.length && sortedVals14.every((val, idx) => val === expected14[idx]);
          tests.push({ name: '14. Selection Sort sorts [64, 25, 12, 22, 11] -> [11, 12, 22, 25, 64]', pass: matches14 });
        } catch(e) { tests.push({ name: '14. Selection Sort', pass: false, err: e.message }); }

        try {
          const res15 = _Interpreter.interpret(_PRESETS.insertionSort);
          const last15 = res15.snapshots[res15.snapshots.length - 1];
          const sortedVals15 = last15.vars.arr ? last15.vars.arr.value.map(v => v.value) : [];
          const expected15 = [5, 6, 11, 12, 13];
          const matches15 = sortedVals15.length === expected15.length && sortedVals15.every((val, idx) => val === expected15[idx]);
          tests.push({ name: '15. Insertion Sort sorts [12, 11, 13, 5, 6] -> [5, 6, 11, 12, 13]', pass: matches15 });
        } catch(e) { tests.push({ name: '15. Insertion Sort', pass: false, err: e.message }); }

        try {
          const res16 = _Interpreter.interpret(_PRESETS.quickSort);
          const last16 = res16.snapshots[res16.snapshots.length - 1];
          const sortedVals16 = last16.vars.arr ? last16.vars.arr.value.map(v => v.value) : [];
          const expected16 = [3, 9, 10, 27, 38, 43, 82];
          const matches16 = sortedVals16.length === expected16.length && sortedVals16.every((val, idx) => val === expected16[idx]);
          tests.push({ name: '16. Quick Sort sorts [38, 27, 43, 3, 9, 82, 10] -> [3, 9, 10, 27, 38, 43, 82]', pass: matches16 });
        } catch(e) { tests.push({ name: '16. Quick Sort', pass: false, err: e.message }); }

        try {
          const res17 = _Interpreter.interpret(_PRESETS.mergeSort);
          const last17 = res17.snapshots[res17.snapshots.length - 1];
          const sortedVals17 = last17.vars.arr ? last17.vars.arr.value.map(v => v.value) : [];
          const expected17 = [3, 9, 10, 27, 38, 43, 82];
          const matches17 = sortedVals17.length === expected17.length && sortedVals17.every((val, idx) => val === expected17[idx]);
          tests.push({ name: '17. Merge Sort sorts [38, 27, 43, 3, 9, 82, 10] -> [3, 9, 10, 27, 38, 43, 82]', pass: matches17 });
        } catch(e) { tests.push({ name: '17. Merge Sort', pass: false, err: e.message }); }

        try {
          const codeFloat = 'bill = 500 * 0.18 + 500\ndiv_res = 4 / 2\nmsg = f"Bill: {bill}"';
          const res18 = _Interpreter.interpret(codeFloat);
          const last18 = res18.snapshots[res18.snapshots.length - 1];
          const b = last18.vars.bill;
          const d = last18.vars.div_res;
          const m = last18.vars.msg;
          const passFloat = b && b.type === 'float' && b.display === '590.0' &&
                            d && d.type === 'float' && d.display === '2.0' &&
                            m && m.value === 'Bill: 590.0';
          tests.push({ name: '18. Float formatting fidelity (590.0, 4/2=2.0, f-string)', pass: passFloat });
        } catch(e) { tests.push({ name: '18. Float formatting fidelity', pass: false, err: e.message }); }

        try {
          const codeOps = 'a = 7 // 2\nb = 7.0 // 2\nc = 2 ** -1\nd = round(2.5)\ne = 0.1 + 0.2\nf = 10 / 3\ns = f"val: {b}"';
          const res19 = _Interpreter.interpret(codeOps);
          const last19 = res19.snapshots[res19.snapshots.length - 1];
          const v = last19.vars;
          const passOps = v.a && v.a.type === 'int' && v.a.value === 3 && v.a.display === '3' &&
                          v.b && v.b.type === 'float' && v.b.value === 3.0 && v.b.display === '3.0' &&
                          v.c && v.c.type === 'float' && v.c.value === 0.5 && v.c.display === '0.5' &&
                          v.d && v.d.type === 'int' && v.d.value === 2 && v.d.display === '2' &&
                          v.e && v.e.type === 'float' && v.e.value === (0.1 + 0.2) &&
                          v.f && v.f.type === 'float' && v.f.value === (10 / 3) &&
                          v.s && v.s.value === 'val: 3.0';
          tests.push({ name: '19. Numeric operations (7//2, 7.0//2, 2**-1, round(2.5), 0.1+0.2, 10/3, f-strings)', pass: !!passOps });
        } catch(e) { tests.push({ name: '19. Numeric operations', pass: false, err: e.message }); }

        const passedCount = tests.filter(t => t.pass).length;
        console.table(tests);
        console.log(`Summary: ${passedCount} / ${tests.length} passed.`);

        resultsEl.innerHTML = `
          ${passedCount} / ${tests.length} Golden Tests Passed ${passedCount === tests.length ? '✅' : '❌'}<br>
          ${tests.map(t => `<div>${t.pass ? '✓' : '✗'} ${t.name}</div>`).join('')}
        `;
        return { passed: passedCount, total: tests.length, tests };
      }

      return { runTests };
    })();

if (typeof window !== 'undefined') {
  window.GoldenTestRunner = GoldenTestRunner;
}
if (typeof global !== 'undefined') {
  global.GoldenTestRunner = GoldenTestRunner;
}
