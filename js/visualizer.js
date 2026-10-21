/* ==========================================================================
   ALGORITHMS & DATA STRUCTURES VISUALIZER (BUBBLE MATRIX, STACK, QUEUE, BFS/DFS)
   ========================================================================== */
var DataStructuresVisualizer = (function() {
  'use strict';

  function getCodeInput() { return document.getElementById('code-input'); }
  function getSnapshots() { return (typeof window !== 'undefined' && window.UI && window.UI.getAllSnapshots) ? window.UI.getAllSnapshots() : ((typeof global !== 'undefined' && global.UI && global.UI.getAllSnapshots) ? global.UI.getAllSnapshots() : []); }
  function getCurrentIndex() { return (typeof window !== 'undefined' && window.UI && window.UI.getCurrentIndex) ? window.UI.getCurrentIndex() : 0; }
  function jumpToSnapshot(idx) {
    if (typeof window !== 'undefined' && window.UI && window.UI.renderSnapshot) window.UI.renderSnapshot(idx);
    else if (typeof global !== 'undefined' && global.UI && global.UI.renderSnapshot) global.UI.renderSnapshot(idx);
  }

      /* ==========================================================================
         DATA STRUCTURES & ALGORITHMS RENDERERS
         ========================================================================== */
      let currentDSMode = 'auto'; // 'auto' | 'array' | 'stack' | 'queue' | 'graph'
      let bubbleDSViewMode = 'matrix'; // 'matrix' (full passes) | 'arena' (live swapping)
      let graphDSViewMode = 'live'; // 'live' (interactive stepping) | 'compare' (side-by-side)

      window.__setBubbleView = function(mode) {
        bubbleDSViewMode = mode;
        if (getSnapshots() && getSnapshots()[getCurrentIndex()]) {
          renderDataStructures(getSnapshots()[getCurrentIndex()], getSnapshots()[getCurrentIndex()].line);
        }
      };

      window.__setGraphView = function(mode) {
        graphDSViewMode = mode;
        if (getSnapshots() && getSnapshots()[getCurrentIndex()]) {
          renderDataStructures(getSnapshots()[getCurrentIndex()], getSnapshots()[getCurrentIndex()].line);
        }
      };

      function renderDataStructures(snap, activeLine) {
        const dsContainer = document.getElementById('ds-visual-container');
        const dsStatusSummary = document.getElementById('ds-status-summary');
        const dsBadge = document.getElementById('ds-active-algo-badge');
        const dsComplexity = document.getElementById('ds-complexity-note');
        if (!dsContainer || !snap) return;

        const vars = Object.assign({}, snap.globals || {}, snap.vars || {});
        const codeText = (getCodeInput() && getCodeInput().value) ? getCodeInput().value : '';

        // Determine effective mode
        let effectiveMode = currentDSMode;
        if (effectiveMode === 'auto') {
          if (vars.graph && (vars.graph.type === 'dict' || (vars.graph.value && typeof vars.graph.value === 'object' && !Array.isArray(vars.graph.value)))) {
            effectiveMode = 'graph';
          } else if (codeText.includes('graph =') || codeText.includes('def dfs') || codeText.includes('dfs(') || codeText.includes('bfs(')) {
            effectiveMode = 'graph';
          } else if (vars.stack && vars.stack.type === 'list') {
            effectiveMode = 'stack';
          } else if (vars.queue && vars.queue.type === 'list') {
            effectiveMode = 'queue';
          } else {
            const hasList = Object.values(vars).some(v => v.type === 'list');
            if (hasList) effectiveMode = 'array';
            else effectiveMode = 'empty';
          }
        }

        if (effectiveMode === 'empty') {
          if (dsBadge) dsBadge.textContent = 'Awaiting Structure';
          if (dsStatusSummary) dsStatusSummary.textContent = 'No list, stack, queue, or graph detected in memory.';
          dsContainer.innerHTML = `
            <div style="color: var(--text-muted); text-align: center; padding: 40px; display: flex; flex-direction: column; align-items: center; gap: 10px;">
              <span style="font-size: 2.2rem;">📊</span>
              <strong style="color: var(--text-main);">No active Data Structure at this step</strong>
              <span style="font-size: 0.82rem;">Step forward or pick one of the algorithm chips (Linear/Binary Search, Bubble Sort, Stack, Queue, Graph) to visualize it!</span>
            </div>`;
          return;
        }

        if (effectiveMode === 'graph') {
          renderGraphDS(snap, vars, dsContainer, dsStatusSummary, dsBadge, dsComplexity);
        } else if (effectiveMode === 'stack') {
          renderStackDS(snap, vars, dsContainer, dsStatusSummary, dsBadge, dsComplexity);
        } else if (effectiveMode === 'queue') {
          renderQueueDS(snap, vars, dsContainer, dsStatusSummary, dsBadge, dsComplexity);
        } else {
          renderArrayDS(snap, vars, dsContainer, dsStatusSummary, dsBadge, dsComplexity);
        }
      }

      function renderArrayDS(snap, vars, container, statusSummary, badge, complexity) {
        // Find best array candidate
        const listEntry = vars.arr || vars.nums || vars.data || Object.values(vars).find(v => v.type === 'list');
        const items = (listEntry && listEntry.value) ? listEntry.value : [];

        // Extract pointers
        const low = vars.low !== undefined ? Number(vars.low.value) : null;
        const mid = vars.mid !== undefined ? Number(vars.mid.value) : null;
        const high = vars.high !== undefined ? Number(vars.high.value) : null;
        const target = vars.target !== undefined ? vars.target.value : null;
        const iVal = vars.i !== undefined ? Number(vars.i.value) : null;
        const jVal = vars.j !== undefined ? Number(vars.j.value) : null;
        const nVal = vars.n !== undefined ? Number(vars.n.value) : items.length;
        const found = vars.found !== undefined ? Boolean(vars.found.value) : (vars.found_idx !== undefined ? Number(vars.found_idx.value) !== -1 : false);
        const found_idx = vars.found_idx !== undefined ? Number(vars.found_idx.value) : null;

        // Detect Algorithm Sub-type
        const isBinarySearch = low !== null && high !== null;
        const isBubbleSort = jVal !== null || vars.temp !== undefined || (snap.code && (snap.code.includes('arr[j]') || snap.code.includes('bubble')));
        const isLinearSearch = !isBinarySearch && !isBubbleSort && iVal !== null && target !== null;

        if (isBinarySearch) {
          if (badge) badge.textContent = '⚡ Binary Search';
          if (statusSummary) {
            statusSummary.innerHTML = `Search Window: <span style="color:var(--accent-green);">low=${low}</span> .. <span style="color:var(--accent-amber);">mid=${mid !== null ? mid : '?'}</span> .. <span style="color:var(--accent-rose);">high=${high}</span> | Target: <strong>${target}</strong>`;
          }
          if (complexity) {
            complexity.innerHTML = `💡 <strong>CBSE Divide &amp; Conquer:</strong> Binary Search divides search space in half each iteration. Time Complexity: <strong>O(log₂ n)</strong>. Best: <strong>O(1)</strong>. Space: <strong>O(1)</strong>. Strictly requires sorted input!`;
          }
        } else if (isBubbleSort) {
          if (badge) badge.textContent = '🫧 Bubble Sort';
          if (statusSummary) {
            const valJ = (jVal !== null && items[jVal] !== undefined) ? items[jVal].display : '?';
            const valJ1 = (jVal !== null && items[jVal + 1] !== undefined) ? items[jVal + 1].display : '?';
            statusSummary.innerHTML = `Pass i=${iVal !== null ? iVal : 0} | Comparing <span style="color:var(--accent-rose); font-weight:bold;">arr[${jVal !== null ? jVal : '?'}] (${valJ})</span> vs <span style="color:var(--accent-amber); font-weight:bold;">arr[${jVal !== null ? jVal + 1 : '?'}] (${valJ1})</span>`;
          }
          if (complexity) {
            complexity.innerHTML = `💡 <strong>CBSE Bubble Sort:</strong> Repeatedly compares adjacent pairs and bubbles the largest item to the end. Total Passes = <strong>n - 1</strong>. Comparisons = <strong>n(n-1)/2</strong>. Time Complexity: <strong>O(n²)</strong>. Space: <strong>O(1)</strong>.`;
          }
        } else if (isLinearSearch) {
          if (badge) badge.textContent = '🔍 Linear Search';
          if (statusSummary) {
            const curVal = items[iVal] !== undefined ? items[iVal].display : '?';
            statusSummary.innerHTML = `Scanning index i=${iVal} | Inspecting <span style="color:var(--accent-blue);">arr[${iVal}] (${curVal})</span> against Target: <strong>${target}</strong>`;
          }
          if (complexity) {
            complexity.innerHTML = `💡 <strong>CBSE Sequential Scan:</strong> Linear search checks every element from index 0 to n-1. Best Case: <strong>O(1)</strong> (first item). Worst/Average Case: <strong>O(n)</strong>. Works on unsorted data.`;
          }
        } else {
          if (badge) badge.textContent = `📊 Array [0..${Math.max(0, items.length - 1)}]`;
          if (statusSummary) {
            statusSummary.textContent = `Length: ${items.length} items in memory list`;
          }
          if (complexity) {
            complexity.innerHTML = `💡 <strong>CBSE Lists:</strong> Python lists are zero-indexed mutable sequences stored by pointer references in memory.`;
          }
        }

        if (items.length === 0) {
          container.innerHTML = `
            <div style="color: var(--text-muted); text-align: center; padding: 30px;">
              [ Empty Array / List ]
            </div>`;
          return;