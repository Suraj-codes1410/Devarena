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

        // Deterministic animation dispatch for modular presets
        const presetSelect = document.getElementById('preset-select');
        const currentKey = (typeof window !== 'undefined' && window.activePresetId) || (presetSelect ? presetSelect.value : null);
        const animRegistry = (typeof window !== 'undefined' && window.DevArenaAnimations) || (typeof DevArenaAnimations !== 'undefined' ? DevArenaAnimations : null);

        if (currentKey && currentKey !== 'custom' && animRegistry && animRegistry[currentKey] && typeof animRegistry[currentKey].render === 'function') {
          const handled = animRegistry[currentKey].render(dsContainer, snap, vars, {
            statusSummary: dsStatusSummary,
            badge: dsBadge,
            complexity: dsComplexity,
            bubbleDSViewMode,
            graphDSViewMode,
            codeInput: getCodeInput(),
            snapshots: (typeof getSnapshots === 'function' ? getSnapshots() : null),
            currentIndex: (typeof getCurrentIndex === 'function' ? getCurrentIndex() : 0),
            escapeHtml
          });
          if (handled !== false) return;
        }

        // Determine effective mode (fallback for custom code and unregistered presets)
        let effectiveMode = currentDSMode;
        if (effectiveMode === 'auto') {
          if (vars.graph && (vars.graph.type === 'dict' || (vars.graph.value && typeof vars.graph.value === 'object' && !Array.isArray(vars.graph.value)))) {
            effectiveMode = 'graph';
          } else if (codeText.includes('graph =') || codeText.includes('def dfs') || codeText.includes('dfs(') || codeText.includes('bfs(') || codeText.includes('class Graph') || codeText.includes('class Node') || codeText.includes('g = Graph')) {
            effectiveMode = 'graph';
          } else if (vars.stack && vars.stack.type === 'list') {
            effectiveMode = 'stack';
          } else if (vars.queue && vars.queue.type === 'list') {
            effectiveMode = 'queue';
          } else {
            const hasList = Object.values(vars).some(v => v && v.type === 'list');
            if (hasList) effectiveMode = 'array';
            else if (codeText.includes('quick_sort') || codeText.includes('Quick Sort') || codeText.includes('merge_sort') || codeText.includes('Merge Sort') || codeText.includes('Selection Sort') || codeText.includes('Insertion Sort') || codeText.includes('Bubble Sort') || codeText.includes('Binary Search') || codeText.includes('Linear Search') || codeText.includes('arr =')) {
              effectiveMode = 'array';
            } else effectiveMode = 'empty';
          }
        }

        if (effectiveMode === 'empty') {
          if (dsBadge) dsBadge.textContent = 'Awaiting Structure';
          if (dsStatusSummary) dsStatusSummary.textContent = 'No list, stack, queue, or graph detected in memory.';
          dsContainer.innerHTML = `
            <div style="color: var(--text-muted); text-align: center; padding: 40px; display: flex; flex-direction: column; align-items: center; gap: 10px;">
              <div>${typeof Icons !== 'undefined' ? Icons.get('barChart', 'ui-icon-xl icon-dim') : ''}</div>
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
        // Find best array candidate across locals, globals, call stack frames, and snapshots
        let listEntry = vars.arr || vars.nums || vars.data || Object.values(vars).find(v => v && v.type === 'list');
        if (!listEntry && snap && snap.globals) {
          listEntry = snap.globals.arr || snap.globals.nums || snap.globals.data || Object.values(snap.globals).find(v => v && v.type === 'list');
        }
        if (!listEntry && snap && snap.callStack && snap.callStack.length > 0) {
          for (let f = snap.callStack.length - 1; f >= 0; f--) {
            const frame = snap.callStack[f];
            if (frame.locals && frame.locals.arr && frame.locals.arr.type === 'list') {
              listEntry = frame.locals.arr;
              break;
            }
          }
        }
        if (!listEntry) {
          const allSnaps = (typeof getSnapshots === 'function' ? getSnapshots() : null) || [];
          for (let s of allSnaps) {
            const sVars = Object.assign({}, s.globals || {}, s.vars || {});
            const cand = sVars.arr || sVars.nums || Object.values(sVars).find(v => v && v.type === 'list');
            if (cand && cand.value && cand.value.length > 0) {
              listEntry = cand;
              break;
            }
          }
        }
        const items = (listEntry && listEntry.value) ? listEntry.value : [];
        const codeInput = getCodeInput();
        const codeText = (codeInput && codeInput.value) ? codeInput.value : (snap && (snap.stmt || snap.code) ? (snap.stmt || snap.code) : '');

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
        const isBinarySearch = (target !== null || codeText.includes('Binary Search') || codeText.includes('binary_search')) && low !== null && high !== null && vars.pivot === undefined && !codeText.includes('quick_sort');
        const isQuickSort = !isBinarySearch && (vars.pivot !== undefined || vars.pi !== undefined || codeText.includes('Quick Sort') || codeText.includes('quick_sort') || codeText.includes('partition'));
        const isMergeSort = !isBinarySearch && !isQuickSort && ((vars.left !== undefined && vars.right !== undefined) || codeText.includes('Merge Sort') || codeText.includes('merge_sort'));
        const isSelectionSort = !isBinarySearch && !isQuickSort && !isMergeSort && (vars.min_idx !== undefined || codeText.includes('Selection Sort') || codeText.includes('min_idx'));
        const isInsertionSort = !isBinarySearch && !isQuickSort && !isMergeSort && !isSelectionSort && (vars.key !== undefined || codeText.includes('Insertion Sort') || (codeText.includes('key =') && jVal !== null));
        const isBubbleSort = !isBinarySearch && !isSelectionSort && !isInsertionSort && !isQuickSort && !isMergeSort && (codeText.includes('Bubble Sort') || (jVal !== null && (vars.temp !== undefined || (snap.stmt && snap.stmt.includes('arr[j]')))));
        const isLinearSearch = !isBinarySearch && !isBubbleSort && !isSelectionSort && !isInsertionSort && !isQuickSort && !isMergeSort && iVal !== null && target !== null;

        if (isBinarySearch) {
          if (badge) badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('zap', 'ui-icon-xs icon-amber') : ''} Binary Search`;
          if (statusSummary) {
            statusSummary.innerHTML = `Search Window: <span style="color:var(--accent-green);">low=${low}</span> .. <span style="color:var(--accent-amber);">mid=${mid !== null ? mid : '?'}</span> .. <span style="color:var(--accent-rose);">high=${high}</span> | Target: <strong>${target}</strong>`;
          }
          if (complexity) {
            complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Divide &amp; Conquer:</strong> Binary Search divides search space in half each iteration. Time Complexity: <strong>O(log₂ n)</strong>. Best: <strong>O(1)</strong>. Space: <strong>O(1)</strong>. Strictly requires sorted input!`;
          }
        } else if (isSelectionSort) {
          if (badge) badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('target', 'ui-icon-xs icon-amber') : ''} Selection Sort`;
          const minIdx = vars.min_idx !== undefined ? Number(vars.min_idx.value) : iVal;
          if (statusSummary) {
            statusSummary.innerHTML = `Pass i=${iVal !== null ? iVal : 0} | Min index min_idx=<span style="color:var(--accent-amber); font-weight:bold;">${minIdx !== null ? minIdx : '?'}</span> | Scanning j=<span style="color:var(--accent-cyan); font-weight:bold;">${jVal !== null ? jVal : '?'}</span>`;
          }
          if (complexity) {
            complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Selection Sort:</strong> Scans unsorted sublist to find the minimum element and performs a single swap per pass. Total Passes = <strong>n - 1</strong>. Comparisons = <strong>n(n-1)/2</strong>. Swaps = <strong>O(n)</strong>. Time Complexity: <strong>O(n²)</strong>. Space: <strong>O(1)</strong>.`;
          }
        } else if (isInsertionSort) {
          if (badge) badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('barChart', 'ui-icon-xs icon-blue') : ''} Insertion Sort`;
          const keyVal = vars.key !== undefined ? vars.key.value : (iVal !== null && items[iVal] ? items[iVal].display : '?');
          if (statusSummary) {
            statusSummary.innerHTML = `Pass i=${iVal !== null ? iVal : 1} | Key to Insert: <span style="color:var(--accent-amber); font-weight:bold;">[ ${keyVal} ]</span> | Shifting j=<span style="color:var(--accent-rose); font-weight:bold;">${jVal !== null ? jVal : '?'}</span>`;
          }
          if (complexity) {
            complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Insertion Sort:</strong> Inserts each element from unsorted part into correct position in sorted prefix (playing cards model). Best Case: <strong>O(n)</strong> (already sorted). Worst Case: <strong>O(n²)</strong>. Space: <strong>O(1)</strong>.`;
          }
        } else if (isQuickSort) {
          if (badge) badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('zap', 'ui-icon-xs icon-amber') : ''} Quick Sort`;
          const pivotVal = vars.pivot !== undefined ? vars.pivot.value : (high !== null && items[high] ? items[high].display : '?');
          if (statusSummary) {
            statusSummary.innerHTML = `Partitioning around Pivot: <span style="color:var(--accent-amber); font-weight:bold;">${pivotVal}</span> | low=${low !== null ? low : 0}, high=${high !== null ? high : items.length - 1}`;
          }
          if (complexity) {
            complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Quick Sort:</strong> Divide-and-conquer partition algorithm. Selects a pivot and partitions array into smaller and greater elements, then sorts subarrays recursively. Average Time: <strong>O(n log n)</strong>. Worst: <strong>O(n²)</strong>. Space: <strong>O(log n)</strong> stack.`;
          }
        } else if (isMergeSort) {
          if (badge) badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('workflow', 'ui-icon-xs icon-purple') : ''} Merge Sort`;
          if (statusSummary) {
            statusSummary.innerHTML = `Merging sorted left and right subarrays into unified target list`;
          }
          if (complexity) {
            complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Merge Sort:</strong> Stable divide-and-conquer algorithm. Recursively divides array into halves and merges sorted sublists. Time Complexity: <strong>O(n log n)</strong> in all cases. Auxiliary Space: <strong>O(n)</strong>.`;
          }
        } else if (isBubbleSort) {
          if (badge) badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('barChart', 'ui-icon-xs icon-cyan') : ''} Bubble Sort`;
          if (statusSummary) {
            const valJ = (jVal !== null && items[jVal] !== undefined) ? items[jVal].display : '?';
            const valJ1 = (jVal !== null && items[jVal + 1] !== undefined) ? items[jVal + 1].display : '?';
            statusSummary.innerHTML = `Pass i=${iVal !== null ? iVal : 0} | Comparing <span style="color:var(--accent-rose); font-weight:bold;">arr[${jVal !== null ? jVal : '?'}] (${valJ})</span> vs <span style="color:var(--accent-amber); font-weight:bold;">arr[${jVal !== null ? jVal + 1 : '?'}] (${valJ1})</span>`;
          }
          if (complexity) {
            complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Bubble Sort:</strong> Repeatedly compares adjacent pairs and bubbles the largest item to the end. Total Passes = <strong>n - 1</strong>. Comparisons = <strong>n(n-1)/2</strong>. Time Complexity: <strong>O(n²)</strong>. Space: <strong>O(1)</strong>.`;
          }
        } else if (isLinearSearch) {
          if (badge) badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('search', 'ui-icon-xs icon-blue') : ''} Linear Search`;
          if (statusSummary) {
            const curVal = items[iVal] !== undefined ? items[iVal].display : '?';
            statusSummary.innerHTML = `Scanning index i=${iVal} | Inspecting <span style="color:var(--accent-blue);">arr[${iVal}] (${curVal})</span> against Target: <strong>${target}</strong>`;
          }
          if (complexity) {
            complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Sequential Scan:</strong> Linear search checks every element from index 0 to n-1. Best Case: <strong>O(1)</strong> (first item). Worst/Average Case: <strong>O(n)</strong>. Works on unsorted data.`;
          }
        } else {
          if (badge) badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('barChart', 'ui-icon-xs icon-blue') : ''} Array [0..${Math.max(0, items.length - 1)}]`;
          if (statusSummary) {
            statusSummary.textContent = `Length: ${items.length} items in memory list`;
          }
          if (complexity) {
            complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Lists:</strong> Python lists are zero-indexed mutable sequences stored by pointer references in memory.`;
          }
        }

        if (items.length === 0) {
          container.innerHTML = `
            <div style="color: var(--text-muted); text-align: center; padding: 30px;">
              [ Empty Array / List ]
            </div>`;
          return;
        }

        // Branch to specialized algorithm visualizers
        if (isBubbleSort) {
          renderBubbleSortVisualizer(snap, items, iVal, jVal, nVal, container);
          return;
        }
        if (isSelectionSort) {
          renderSelectionSortVisualizer(snap, items, iVal, jVal, vars.min_idx !== undefined ? Number(vars.min_idx.value) : null, nVal, container);
          return;
        }
        if (isInsertionSort) {
          renderInsertionSortVisualizer(snap, items, iVal, jVal, vars.key !== undefined ? vars.key.value : null, nVal, container);
          return;
        }
        if (isQuickSort) {
          renderQuickSortVisualizer(snap, items, vars, container);
          return;
        }
        if (isMergeSort) {
          renderMergeSortVisualizer(snap, items, vars, container);
          return;
        }

        // BINARY SEARCH & LINEAR SEARCH & GENERAL ARRAY VISUALIZER
        renderStandardArrayVisualizer(items, isBinarySearch, isLinearSearch, low, mid, high, target, found, found_idx, iVal, container);
      }

      function renderSelectionSortVisualizer(snap, items, iVal, jVal, minIdx, nVal, container) {
        const cardsHtml = items.map((it, idx) => {
          const isSorted = iVal !== null && idx < iVal;
          const isMin = minIdx !== null && idx === minIdx;
          const isScanning = jVal !== null && idx === jVal;
          const isTargetSlot = iVal !== null && idx === iVal;

          let cls = 'ds-card ds-card-normal';
          let check = '';
          let tag = '';

          if (isSorted) {
            cls = 'ds-card ds-card-sorted';
            check = '<span class="ds-card-check">✓</span>';
          } else if (isMin) {
            cls = 'ds-card ds-card-left active-compare';
            tag = '<span style="position:absolute; top:-20px; font-size:0.7rem; font-weight:900; color:var(--accent-amber);">▼ MIN</span>';
          } else if (isScanning) {
            cls = 'ds-card ds-card-right active-compare';
            tag = '<span style="position:absolute; top:-20px; font-size:0.7rem; font-weight:900; color:var(--accent-cyan);">▲ j</span>';
          } else if (isTargetSlot) {
            tag = '<span style="position:absolute; top:-20px; font-size:0.7rem; font-weight:900; color:var(--accent-blue);">▼ SLOT</span>';
          }

          return `
            <div class="${cls}" style="width: 58px; height: 58px; font-size: 1.22rem; position: relative;">
              ${tag}
              <span>${escapeHtml(it.display)}</span>
              ${check}
            </div>
          `;
        }).join('');

        const indicesHtml = items.map((_, idx) => `
          <div style="width: 58px; text-align: center; font-size: 0.85rem; font-weight: 800; color: var(--text-muted); font-family: var(--font-mono);">
            [${idx}]
          </div>
        `).join('');

        const statusMsg = `
          <span>Pass <strong>${iVal !== null ? iVal + 1 : 1}</strong> of ${items.length - 1} | 
          Sorted Prefix: <strong style="color:var(--accent-green);">arr[0..${iVal !== null ? Math.max(0, iVal - 1) : 0}]</strong> | 
          Current Min: <strong style="color:var(--accent-amber);">${minIdx !== null && items[minIdx] ? items[minIdx].display : '?'} (${minIdx !== null ? 'index ' + minIdx : 'initial'})</strong></span>
        `;

        container.innerHTML = `
          <div style="display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 24px; background: var(--bg-surface-raised); border-radius: var(--radius-md); border: 1px solid var(--border-color);">
            <div style="font-size: 0.95rem; font-weight: 800; color: var(--text-main); display:flex; align-items:center; gap:8px;">
              <span style="display:inline-flex; align-items:center; gap:6px;">${typeof Icons !== 'undefined' ? Icons.get('target', 'ui-icon-xs icon-amber') : ''} Selection Sort Minimum Search</span>
            </div>
            <div style="padding: 8px 16px; border-radius: 6px; background: var(--bg-surface); border: 1px solid var(--border-color); font-size: 0.88rem;">
              ${statusMsg}
            </div>
            <div style="display: flex; gap: 12px; align-items: center; margin-top: 10px;">
              ${indicesHtml}
            </div>
            <div style="display: flex; gap: 12px; align-items: center;">
              ${cardsHtml}
            </div>
            <div style="display: flex; gap: 10px; margin-top: 12px;">
              <button class="btn btn-primary" onclick="stepForward()" style="font-size: 0.82rem; display:inline-flex; align-items:center; gap:5px;">
                ${typeof Icons !== 'undefined' ? Icons.get('chevronRight', 'ui-icon-xs') : ''} Step Next Microstep
              </button>
            </div>
          </div>
        `;
      }

      function renderInsertionSortVisualizer(snap, items, iVal, jVal, keyVal, nVal, container) {
        const cardsHtml = items.map((it, idx) => {
          const isSorted = iVal !== null && idx < iVal;
          const isShifting = jVal !== null && idx === jVal;
          const isTargetSlot = jVal !== null && idx === jVal + 1;

          let cls = 'ds-card ds-card-normal';
          let check = '';
          let tag = '';

          if (isSorted) {
            cls = 'ds-card ds-card-sorted';
            check = '<span class="ds-card-check">✓</span>';
          }
          if (isShifting) {
            cls = 'ds-card ds-card-right active-compare';
            tag = '<span style="position:absolute; top:-20px; font-size:0.7rem; font-weight:900; color:var(--accent-rose);">▲ j</span>';
          } else if (isTargetSlot) {
            tag = '<span style="position:absolute; top:-20px; font-size:0.7rem; font-weight:900; color:var(--accent-cyan);">▼ j+1</span>';
          }

          return `
            <div class="${cls}" style="width: 58px; height: 58px; font-size: 1.22rem; position: relative;">
              ${tag}
              <span>${escapeHtml(it.display)}</span>
              ${check}
            </div>
          `;
        }).join('');

        const indicesHtml = items.map((_, idx) => `
          <div style="width: 58px; text-align: center; font-size: 0.85rem; font-weight: 800; color: var(--text-muted); font-family: var(--font-mono);">
            [${idx}]
          </div>
        `).join('');

        const keyDisplay = keyVal !== null && keyVal !== undefined ? keyVal : (iVal !== null && items[iVal] ? items[iVal].display : '?');

        const statusMsg = `
          <span>Pass <strong>i=${iVal !== null ? iVal : 1}</strong> | 
          Key to Insert: <strong style="color:var(--accent-amber); font-size:1.05rem;">[ ${keyDisplay} ]</strong> | 
          Comparing with sorted item at index j=${jVal !== null ? jVal : '?'}</span>
        `;

        container.innerHTML = `
          <div style="display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 24px; background: var(--bg-surface-raised); border-radius: var(--radius-md); border: 1px solid var(--border-color);">
            <div style="font-size: 0.95rem; font-weight: 800; color: var(--text-main); display:flex; align-items:center; gap:8px;">
              <span>🃏 Insertion Sort Playing Cards Model</span>
            </div>
            <div style="padding: 8px 16px; border-radius: 6px; background: var(--bg-surface); border: 1px solid var(--border-color); font-size: 0.88rem;">
              ${statusMsg}
            </div>
            <div style="display: flex; gap: 12px; align-items: center; margin-top: 10px;">
              ${indicesHtml}
            </div>
            <div style="display: flex; gap: 12px; align-items: center;">
              ${cardsHtml}
            </div>
            <div style="display: flex; gap: 10px; margin-top: 12px;">
              <button class="btn btn-primary" onclick="stepForward()" style="font-size: 0.82rem; display:inline-flex; align-items:center; gap:5px;">
                ${typeof Icons !== 'undefined' ? Icons.get('chevronRight', 'ui-icon-xs') : ''} Step Next Microstep
              </button>
            </div>
          </div>
        `;
      }

      function renderQuickSortVisualizer(snap, items, vars, container) {
        const pivotVal = vars.pivot !== undefined ? vars.pivot.value : null;
        const low = vars.low !== undefined ? Number(vars.low.value) : 0;
        const high = vars.high !== undefined ? Number(vars.high.value) : items.length - 1;
        const iVal = vars.i !== undefined ? Number(vars.i.value) : null;
        const jVal = vars.j !== undefined ? Number(vars.j.value) : null;

        const cardsHtml = items.map((it, idx) => {
          const isPivot = idx === high;
          const isScanning = idx === jVal;
          const isPartitionBoundary = idx === iVal;
          const inSubarray = idx >= low && idx <= high;

          let cls = 'ds-card ds-card-normal';
          let tag = '';

          if (isPivot) {
            cls = 'ds-card ds-card-left active-compare';
            tag = '<span style="position:absolute; top:-20px; font-size:0.7rem; font-weight:900; color:var(--accent-amber);">PIVOT</span>';
          } else if (isScanning) {
            cls = 'ds-card ds-card-right active-compare';
            tag = '<span style="position:absolute; top:-20px; font-size:0.7rem; font-weight:900; color:var(--accent-cyan);">▲ j</span>';
          } else if (isPartitionBoundary) {
            tag = '<span style="position:absolute; top:-20px; font-size:0.7rem; font-weight:900; color:var(--accent-rose);">▼ i</span>';
          } else if (!inSubarray) {
            cls = 'ds-card ds-card-eliminated';
          }

          return `
            <div class="${cls}" style="width: 58px; height: 58px; font-size: 1.22rem; position: relative;">
              ${tag}
              <span>${escapeHtml(it.display)}</span>
            </div>
          `;
        }).join('');

        const indicesHtml = items.map((_, idx) => `
          <div style="width: 58px; text-align: center; font-size: 0.85rem; font-weight: 800; color: var(--text-muted); font-family: var(--font-mono);">
            [${idx}]
          </div>
        `).join('');

        const statusMsg = `
          <span>Active Partition Subarray: <strong style="color:var(--accent-blue);">[${low}..${high}]</strong> | 
          Pivot Element: <strong style="color:var(--accent-amber); font-size:1.05rem;">${pivotVal !== null ? pivotVal : '?'}</strong> | 
          Partition Index i=${iVal !== null ? iVal : '?'}</span>
        `;

        container.innerHTML = `
          <div style="display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 24px; background: var(--bg-surface-raised); border-radius: var(--radius-md); border: 1px solid var(--border-color);">
            <div style="font-size: 0.95rem; font-weight: 800; color: var(--text-main); display:flex; align-items:center; gap:8px;">
              <span style="display:inline-flex; align-items:center; gap:6px;">${typeof Icons !== 'undefined' ? Icons.get('zap', 'ui-icon-xs icon-amber') : ''} Quick Sort Divide &amp; Conquer Partition</span>
            </div>
            <div style="padding: 8px 16px; border-radius: 6px; background: var(--bg-surface); border: 1px solid var(--border-color); font-size: 0.88rem;">
              ${statusMsg}
            </div>
            <div style="display: flex; gap: 12px; align-items: center; margin-top: 10px;">
              ${indicesHtml}
            </div>
            <div style="display: flex; gap: 12px; align-items: center;">
              ${cardsHtml}
            </div>
            <div style="display: flex; gap: 10px; margin-top: 12px;">
              <button class="btn btn-primary" onclick="stepForward()" style="font-size: 0.82rem; display:inline-flex; align-items:center; gap:5px;">
                ${typeof Icons !== 'undefined' ? Icons.get('chevronRight', 'ui-icon-xs') : ''} Step Next Microstep
              </button>
            </div>
          </div>
        `;
      }

      function renderMergeSortVisualizer(snap, items, vars, container) {
        const leftItems = (vars.left && vars.left.value) ? vars.left.value : [];
        const rightItems = (vars.right && vars.right.value) ? vars.right.value : [];

        const mainCardsHtml = items.map((it, idx) => `
          <div class="ds-card ds-card-normal" style="width: 52px; height: 52px; font-size: 1.1rem;">
            <span>${escapeHtml(it.display)}</span>
          </div>
        `).join('');

        const leftCardsHtml = leftItems.map(it => `
          <div class="ds-card ds-card-sorted" style="width: 46px; height: 46px; font-size: 1rem;">
            <span>${escapeHtml(it.display)}</span>
          </div>
        `).join('');

        const rightCardsHtml = rightItems.map(it => `
          <div class="ds-card ds-card-sorted" style="width: 46px; height: 46px; font-size: 1rem;">
            <span>${escapeHtml(it.display)}</span>
          </div>
        `).join('');

        container.innerHTML = `
          <div style="display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 24px; background: var(--bg-surface-raised); border-radius: var(--radius-md); border: 1px solid var(--border-color);">
            <div style="font-size: 0.95rem; font-weight: 800; color: var(--text-main);">
              <span style="display:inline-flex; align-items:center; gap:6px;">${typeof Icons !== 'undefined' ? Icons.get('workflow', 'ui-icon-xs icon-purple') : ''} Merge Sort Subarray Divide &amp; Conquer</span>
            </div>

            <div style="display: flex; gap: 24px; align-items: center; flex-wrap: wrap; justify-content: center;">
              <div style="display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 6px;">
                <span style="font-size: 0.76rem; font-weight: 800; color: var(--accent-cyan);">LEFT SUBARRAY</span>
                <div style="display: flex; gap: 8px;">${leftCardsHtml || '<span style="font-size:0.76rem; color:var(--text-dim);">(empty)</span>'}</div>
              </div>

              <span style="font-size: 1.1rem; color: var(--accent-amber); font-weight: 900; display:inline-flex; align-items:center; gap:4px;">⇄ MERGE ➔</span>

              <div style="display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 6px;">
                <span style="font-size: 0.76rem; font-weight: 800; color: var(--accent-purple);">RIGHT SUBARRAY</span>
                <div style="display: flex; gap: 8px;">${rightCardsHtml || '<span style="font-size:0.76rem; color:var(--text-dim);">(empty)</span>'}</div>
              </div>
            </div>

            <div style="display: flex; flex-direction: column; align-items: center; gap: 6px; margin-top: 6px;">
              <span style="font-size: 0.8rem; font-weight: 800; color: var(--text-muted);">MAIN TARGET ARRAY (arr)</span>
              <div style="display: flex; gap: 10px;">${mainCardsHtml}</div>
            </div>

            <div style="display: flex; gap: 10px; margin-top: 8px;">
              <button class="btn btn-primary" onclick="stepForward()" style="font-size: 0.82rem; display:inline-flex; align-items:center; gap:5px;">
                ${typeof Icons !== 'undefined' ? Icons.get('chevronRight', 'ui-icon-xs') : ''} Step Next Microstep
              </button>
            </div>
          </div>
        `;
      }

      function renderBubbleSortVisualizer(snap, items, iVal, jVal, nVal, container) {
        const viewTabs = `
          <div class="ds-bubble-view-tabs">
            <div style="font-size:0.84rem; font-weight:800; color:var(--text-main); display:flex; align-items:center; gap:8px;">
              <span style="display:inline-flex; align-items:center; gap:6px;">${typeof Icons !== 'undefined' ? Icons.get('barChart', 'ui-icon-xs icon-cyan') : ''} Bubble Sort Visualizer</span>
              <span style="font-size:0.72rem; color:var(--text-muted); font-weight:normal;">(Pass 1 Adjacent Comparison &amp; Swaps Matrix)</span>
            </div>
            <div class="ds-bubble-view-btn-group">
              <button class="ds-bubble-view-btn ${bubbleDSViewMode === 'matrix' ? 'active' : ''}" onclick="window.__setBubbleView('matrix')" style="display:inline-flex; align-items:center; gap:5px;">${typeof Icons !== 'undefined' ? Icons.get('table', 'ui-icon-xs') : ''} Full Passes Matrix</button>
              <button class="ds-bubble-view-btn ${bubbleDSViewMode === 'arena' ? 'active' : ''}" onclick="window.__setBubbleView('arena')" style="display:inline-flex; align-items:center; gap:5px;">${typeof Icons !== 'undefined' ? Icons.get('play', 'ui-icon-xs') : ''} Live Swapping Arena</button>
            </div>
          </div>
        `;

        if (bubbleDSViewMode === 'arena') {
          renderBubbleArenaView(items, iVal, jVal, nVal, container, viewTabs);
          return;
        }

        container.innerHTML = `
          <div class="ds-bubble-container">
            ${viewTabs}
            ${renderBubbleMatrixView(items, iVal, jVal)}
          </div>
        `;
        return;
      }

      function renderBubbleArenaView(items, iVal, jVal, nVal, container, viewTabs) {
        const hasValidPair = jVal !== null && jVal >= 0 && jVal < items.length - 1;
        const valLeft = hasValidPair ? Number(items[jVal].value !== undefined ? items[jVal].value : items[jVal].display) : null;
        const valRight = hasValidPair ? Number(items[jVal + 1].value !== undefined ? items[jVal + 1].value : items[jVal + 1].display) : null;
        const willSwap = hasValidPair && (valLeft > valRight);

        const cardsHtml = items.map((it, idx) => {
          const isLeft = idx === jVal;
          const isRight = idx === jVal + 1;
          const isSorted = iVal !== null && idx >= (nVal - iVal);
          let cls = 'ds-card ds-card-normal';
          let check = '';
          if (isLeft) cls = 'ds-card ds-card-left active-compare';
          else if (isRight) cls = 'ds-card ds-card-right active-compare';
          else if (isSorted) {
            cls = 'ds-card ds-card-sorted';
            check = '<span class="ds-card-check">✓</span>';
          }
          return `
            <div id="arena-card-${idx}" class="${cls}" style="width: 58px; height: 58px; font-size: 1.22rem;">
              <span>${escapeHtml(it.display)}</span>
              ${check}
            </div>
          `;
        }).join('');

        const indicesHtml = items.map((_, idx) => `
          <div style="width: 58px; text-align: center; font-size: 0.85rem; font-weight: 800; color: var(--text-muted); font-family: var(--font-mono);">
            [${idx}]
          </div>
        `).join('');

        const pointersHtml = items.map((_, idx) => {
          let tag = '';
          if (idx === jVal) tag = '<span style="color:var(--accent-rose); font-weight:900;">▲ j</span>';
          else if (idx === jVal + 1) tag = '<span style="color:var(--accent-amber); font-weight:900;">▲ j+1</span>';
          return `<div style="width: 58px; text-align: center; font-size: 0.8rem;">${tag}</div>`;
        }).join('');

        let statusMsg = '';
        if (hasValidPair) {
          if (willSwap) {
            statusMsg = `<span style="color: #ef4444; font-weight: 900;">arr[${jVal}] (${valLeft}) &gt; arr[${jVal + 1}] (${valRight}) ➔ Out of order! Swap required ⇄</span>`;
          } else {
            statusMsg = `<span style="color: #10b981; font-weight: 900;">arr[${jVal}] (${valLeft}) &le; arr[${jVal + 1}] (${valRight}) ➔ Already in order! No swap needed ✖</span>`;
          }
        } else {
          statusMsg = `<span>Iteration complete for this pass.</span>`;
        }

        container.innerHTML = `
          <div class="ds-bubble-container">
            ${viewTabs}
            <div style="display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 24px; background: var(--bg-surface-raised); border-radius: var(--radius-md); border: 1px solid var(--border-color);">
              <div style="font-size: 0.95rem; font-weight: 800; color: var(--text-main);">
                Pass ${iVal !== null ? iVal + 1 : 1} • Comparison Step ${jVal !== null ? jVal + 1 : 1}
              </div>

              <div style="padding: 8px 16px; border-radius: 6px; background: var(--bg-surface); border: 1px solid var(--border-color); font-size: 0.88rem;">
                ${statusMsg}
              </div>

              <div style="display: flex; gap: 12px; align-items: center; margin-top: 10px;">
                ${indicesHtml}
              </div>

              <div style="display: flex; gap: 12px; align-items: center;">
                ${cardsHtml}
              </div>

              <div style="display: flex; gap: 12px; align-items: center;">
                ${pointersHtml}
              </div>

              <div style="display: flex; gap: 10px; margin-top: 12px;">
                ${willSwap ? `
                  <button class="btn" onclick="window.__triggerLiveSwap(${jVal}, ${jVal + 1})" style="background: var(--accent-amber); color: #000; font-weight: 800; padding: 6px 14px; font-size: 0.82rem; border-radius: 4px; cursor: pointer; display:inline-flex; align-items:center; gap:5px;">
                    ${typeof Icons !== 'undefined' ? Icons.get('refresh', 'ui-icon-xs') : ''} Animate Card Swap
                  </button>
                ` : ''}
                <button class="btn" onclick="stepForward()" style="background: var(--accent-blue); color: #fff; font-weight: 800; padding: 6px 14px; font-size: 0.82rem; border-radius: 4px; cursor: pointer; display:inline-flex; align-items:center; gap:5px;">
                  ${typeof Icons !== 'undefined' ? Icons.get('chevronRight', 'ui-icon-xs') : ''} Step Next Microstep
                </button>
              </div>
            </div>
          </div>
        `;
      }

      window.__triggerLiveSwap = function(j, jNext) {
        const card1 = document.getElementById('arena-card-' + j);
        const card2 = document.getElementById('arena-card-' + jNext);
        if (card1 && card2) {
          card1.classList.add('swapping-right');
          card2.classList.add('swapping-left');
          setTimeout(() => {
            const temp = card1.innerHTML;
            card1.innerHTML = card2.innerHTML;
            card2.innerHTML = temp;
            card1.classList.remove('swapping-right');
            card2.classList.remove('swapping-left');
          }, 600);
        }
      };

      let selectedBubblePass = null; // null = auto follow currentI, or 0..n-2, or 'all'

      window.__setBubblePass = function(pass) {
        selectedBubblePass = pass;
        if (getSnapshots() && getSnapshots()[getCurrentIndex()]) {
          renderDataStructures(getSnapshots()[getCurrentIndex()], getSnapshots()[getCurrentIndex()].line);
        }
      };

      window.__jumpToBubbleIteration = function(passIdx, j) {
        if (Array.isArray(getSnapshots())) {
          let targetI = passIdx;
          let targetJ = j;
          if (targetJ === undefined) {
            targetJ = targetI;
            targetI = (selectedBubblePass !== null && selectedBubblePass !== 'all') ? Number(selectedBubblePass) : 0;
          }
          const matchIdx = getSnapshots().findIndex(s => {
            if (!s.vars || s.vars.j === undefined) return false;
            const matchesJ = Number(s.vars.j.value) === Number(targetJ);
            const matchesI = s.vars.i !== undefined ? Number(s.vars.i.value) === Number(targetI) : (Number(targetI) === 0);
            return matchesJ && matchesI;
          });
          if (matchIdx !== -1) {
            jumpToSnapshot(matchIdx);
          }
        }
      };

      function getInitialBubbleArray(currentItems) {
        if (Array.isArray(getSnapshots()) && getSnapshots().length > 0) {
          for (const s of getSnapshots()) {
            if (s.vars && s.vars.arr && Array.isArray(s.vars.arr.value) && s.vars.arr.value.length > 0) {
              return s.vars.arr.value.map(it => typeof it.value === 'number' ? it.value : Number(it.display !== undefined ? it.display : it));
            }
          }
        }
        if (currentItems && currentItems.length > 0) {
          return currentItems.map(it => typeof it.value === 'number' ? it.value : Number(it.display !== undefined ? it.display : it));
        }
        return [18, 32, -11, 6, 68, 2, -34];
      }

      function computeAllBubblePasses(origArr) {
        const n = origArr.length;
        let sim = [...origArr];
        const passes = [];

        for (let i = 0; i < n - 1; i++) {
          const iterations = [];
          for (let j = 0; j < n - 1 - i; j++) {
            const arrBefore = [...sim];
            const valLeft = arrBefore[j];
            const valRight = arrBefore[j + 1];
            const willSwap = valLeft > valRight;
            if (willSwap) {
              const temp = sim[j];
              sim[j] = sim[j + 1];
              sim[j + 1] = temp;
            }
            iterations.push({
              j,
              arrBefore,
              arrAfter: [...sim],
              valLeft,
              valRight,
              willSwap
            });
          }
          passes.push({
            passIdx: i,
            iterations,
            resultArr: [...sim],
            sortedIndices: Array.from({ length: i + 1 }, (_, k) => n - 1 - k)
          });
        }
        return passes;
      }

      function renderBubbleMatrixView(currentItems, currentI, currentJ) {
        const initialArr = getInitialBubbleArray(currentItems);
        const passes = computeAllBubblePasses(initialArr);
        const n = initialArr.length;
        const colWidth = 64;
        const cardCenter = 26;
        const arcBottom = 36;
        const svgWidth = Math.max(n * colWidth, 480);

        const currentPassIdx = (currentI !== null && currentI >= 0 && currentI < n - 1) ? currentI : 0;
        const effectivePass = selectedBubblePass === 'all' ? 'all' : (selectedBubblePass !== null ? Number(selectedBubblePass) : currentPassIdx);

        const indicesHtml = initialArr.map((_, idx) => `<div class="ds-bubble-idx-cell">${idx}</div>`).join('');

        // Navigation pills for passes
        const passPillsHtml = `
          <div class="ds-bubble-pass-pills">
            <span style="font-size: 0.74rem; font-weight: 800; color: var(--text-muted); margin-right: 4px;">Pass:</span>
            ${passes.map((p, pIdx) => {
              const isPillActive = (effectivePass !== 'all' && effectivePass === pIdx);
              const isNow = (currentPassIdx === pIdx);
              return `
                <button class="ds-bubble-pass-pill ${isPillActive ? 'active' : ''}" onclick="window.__setBubblePass(${pIdx})">
                  <span>Pass ${pIdx + 1}</span>
                  ${isNow ? '<span style="font-size: 0.6rem; background: #f59e0b; color: #000; padding: 1px 4px; border-radius: 999px; font-weight: 900;">ACTIVE</span>' : ''}
                </button>
              `;
            }).join('')}
            <button class="ds-bubble-pass-pill ${effectivePass === 'all' ? 'active' : ''}" onclick="window.__setBubblePass('all')" style="margin-left: 4px;">
              <span style="display:inline-flex; align-items:center; gap:4px;">${typeof Icons !== 'undefined' ? Icons.get('table', 'ui-icon-xs') : ''} All Passes Matrix</span>
            </button>
          </div>
        `;

        function renderSinglePassSection(passObj, isExpandedAll = false) {
          const passI = passObj.passIdx;
          const rows = [];

          passObj.iterations.forEach(iter => {
            const isCurrentStep = (currentI === passI && currentJ === iter.j);
            const x1 = iter.j * colWidth + cardCenter;
            const x2 = (iter.j + 1) * colWidth + cardCenter;
            const xMid = (x1 + x2) / 2;

            const cards = iter.arrBefore.map((val, idx) => {
              const isLeft = idx === iter.j;
              const isRight = idx === iter.j + 1;
              const isAlreadySorted = idx > (n - 1 - passI);

              let cls = 'ds-card ds-card-normal';
              let check = '';
              if (isLeft) {
                cls = `ds-card ds-card-left ${isCurrentStep ? 'active-compare' : ''}`;
              } else if (isRight) {
                cls = `ds-card ds-card-right ${isCurrentStep ? 'active-compare' : ''}`;
              } else if (isAlreadySorted) {
                cls = 'ds-card ds-card-sorted';
                check = '<span class="ds-card-check">✓</span>';
              }
              return `<div class="${cls}"><span>${val}</span>${check}</div>`;
            }).join('');

            const arc = `
              <div class="ds-bubble-arc-wrap" style="width: ${svgWidth}px;">
                <svg class="ds-bubble-arc-svg ${isCurrentStep ? 'ds-animated-arc' : ''}" viewBox="0 0 ${svgWidth} 44" style="width:${svgWidth}px;height:44px;">
                  <path d="M ${x1} 2 C ${x1} ${arcBottom}, ${x2} ${arcBottom}, ${x2} 2"
                        fill="none" stroke="#0284c7" stroke-width="2.5" />
                  <polygon points="${x1 - 4},8 ${x1 + 4},8 ${x1},0" fill="#0284c7" />
                  <polygon points="${x2 - 4},8 ${x2 + 4},8 ${x2},0" fill="#0284c7" />
                </svg>
                <div class="ds-arc-badge" style="left: ${xMid}px; top: 22px;">
                  <span>${iter.willSwap ? '⇄' : '✖'}</span>
                </div>
              </div>
            `;

            rows.push(`
              <div class="ds-bubble-row ${isCurrentStep ? 'active-row' : ''}" onclick="window.__jumpToBubbleIteration(${passI}, ${iter.j})" title="Pass ${passI + 1}, Iteration ${iter.j + 1}: Compare arr[${iter.j}] (${iter.valLeft}) and arr[${iter.j + 1}] (${iter.valRight})">
                <div class="ds-bubble-row-inner">
                  <div class="ds-bubble-iter-label">
                    <span>${iter.j === 0 ? `Pass ${passI + 1}` : ''}</span>
                    <span style="font-size: 1.05rem; font-weight: 900;">${iter.j + 1}</span>
                    ${isCurrentStep ? '<span class="ds-active-step-tag">ACTIVE</span>' : ''}
                  </div>
                  <div class="ds-bubble-cards-row">${cards}</div>
                </div>
                ${arc}
              </div>
            `);
          });

          // Result Row
          const isPassEnd = (currentI === passI && (currentJ === null || currentJ >= n - 2 - passI)) || (currentI !== null && currentI > passI);
          const newlySortedIdx = n - 1 - passI;
          const newlySortedVal = passObj.resultArr[newlySortedIdx];

          const resultCards = passObj.resultArr.map((val, idx) => {
            const isSorted = passObj.sortedIndices.includes(idx);
            const cls = isSorted ? 'ds-card ds-card-sorted' : 'ds-card ds-card-normal';
            const check = isSorted ? '<span class="ds-card-check">✓</span>' : '';
            return `<div class="${cls}"><span>${val}</span>${check}</div>`;
          }).join('');

          rows.push(`
            <div class="ds-bubble-row ${isPassEnd ? 'active-row' : ''}" style="margin-top: 6px; padding-top: 8px; border-top: 2px solid var(--border-color);">
              <div class="ds-bubble-row-inner">
                <div class="ds-bubble-iter-label" style="font-size: 0.8rem; color: var(--accent-green); font-weight: 800;">
                  <span>Pass ${passI + 1}</span>
                  <span>Result</span>
                </div>
                <div class="ds-bubble-cards-row">${resultCards}</div>
              </div>
              <div style="font-size: 0.74rem; color: var(--accent-green); font-weight: 700; margin-left: 106px; padding-top: 4px;">
                ✓ Pass ${passI + 1} Complete: Element <strong>${newlySortedVal}</strong> placed into sorted position at index [${newlySortedIdx}]
              </div>
            </div>
          `);

          return `
            <div class="ds-bubble-pass-block" style="${isExpandedAll ? 'margin-bottom: 20px; padding-bottom: 14px; border-bottom: 2px dashed var(--border-color);' : ''}">
              ${isExpandedAll ? `<div style="font-size: 0.88rem; font-weight: 900; color: var(--text-main); margin-bottom: 8px;">Pass ${passI + 1} of ${passes.length} (${passObj.iterations.length} Comparisons)</div>` : ''}
              ${rows.join('')}
            </div>
          `;
        }

        let matrixContent = '';
        if (effectivePass === 'all') {
          matrixContent = passes.map(p => renderSinglePassSection(p, true)).join('');
        } else {
          const passToRender = passes[effectivePass] || passes[0];
          matrixContent = renderSinglePassSection(passToRender, false);
        }

        return `
          <div class="ds-bubble-matrix">
            ${passPillsHtml}
            <div class="ds-bubble-header-row">
              <div class="ds-bubble-col-label">Index</div>
              <div class="ds-bubble-indices">
                ${indicesHtml}
              </div>
            </div>
            ${matrixContent}
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 6px 12px; margin-top: 6px; font-size: 0.74rem; color: var(--text-muted); font-style: italic; border-top: 1px solid var(--border-color);">
              <span>Bubble Sort Adjacent Element Swaps</span>
              <span style="display:inline-flex; align-items:center; gap:4px;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs') : ''} Click any iteration row to jump to that comparison step</span>
            </div>
          </div>
        `;
      }

      function renderStandardArrayVisualizer(items, isBinarySearch, isLinearSearch, low, mid, high, target, found, found_idx, iVal, container) {
        if (!items || items.length === 0) {
          container.innerHTML = '<div style="color:var(--text-muted);text-align:center;padding:24px;">[ Empty Array ]</div>';
          return;
        }

        const n = items.length;
        const colWidth = 64;
        const cardCenter = 26;

        // Target / Status pill header matching search intuition
        let targetPillHtml = '';
        if (target !== null && target !== undefined) {
          targetPillHtml = `
            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding:10px 14px; background:var(--bg-surface-raised); border:1px solid var(--border-color); border-radius:var(--radius-md); margin-bottom:12px;">
              <div style="display:flex; align-items:center; gap:10px;">
                <span style="font-size:0.88rem; font-weight:900; color:var(--text-main); display:inline-flex; align-items:center; gap:5px;">${typeof Icons !== 'undefined' ? Icons.get('target', 'ui-icon-xs icon-amber') : ''} Target Value:</span>
                <div class="ds-card ds-card-right" style="width:44px; height:44px; min-width:44px; font-size:1.1rem; box-shadow:0 0 10px rgba(234, 179, 8, 0.45);">
                  <span>${escapeHtml(target)}</span>
                </div>
              </div>
              <div style="font-size:0.82rem; font-weight:800;">
                ${isBinarySearch ? `
                  <span style="color:var(--accent-green);">low=${low !== null ? low : '?'}</span> &nbsp;•&nbsp; 
                  <span style="color:var(--accent-amber); font-weight:900;">mid=${mid !== null ? mid : '?'}</span> &nbsp;•&nbsp; 
                  <span style="color:var(--accent-rose);">high=${high !== null ? high : '?'}</span>
                ` : `
                  <span style="color:var(--accent-blue); font-weight:900;">Scanning index i = ${iVal !== null ? iVal : '?'}</span>
                `}
                ${found ? ` &nbsp;➔&nbsp; <span style="color:var(--accent-green); font-weight:900; display:inline-flex; align-items:center; gap:4px;">${typeof Icons !== 'undefined' ? Icons.get('checkCircle', 'ui-icon-xs icon-emerald') : ''} TARGET LOCATED!</span>` : ''}
              </div>
            </div>
          `;
        }

        // 1. Index Header Row
        const indicesHtml = items.map((_, idx) => `<div class="ds-bubble-idx-cell">${idx}</div>`).join('');

        // 2. Determine Active Index & Card States
        const activeIdx = isLinearSearch ? iVal : (isBinarySearch ? mid : null);
        const cards = items.map((it, idx) => {
          const valNum = it.value !== undefined ? it.value : it.display;
          const isMatch = (found && (idx === found_idx || (isBinarySearch && idx === mid) || (isLinearSearch && idx === iVal && it.value === target))) || 
                          (it.value === target && (idx === activeIdx || idx === found_idx));
          const isComparing = (idx === activeIdx) && !isMatch;
          const isEliminated = (isBinarySearch && ((low !== null && idx < low) || (high !== null && idx > high))) ||
                               (isLinearSearch && iVal !== null && idx < iVal && !isMatch);

          let cls = 'ds-card ds-card-normal';
          let check = '';
          let pointerTag = '';

          if (isMatch) {
            cls = 'ds-card ds-card-sorted';
            check = '<span class="ds-card-check">✓</span>';
          } else if (isComparing) {
            cls = isBinarySearch ? 'ds-card ds-card-right active-compare' : 'ds-card ds-card-left active-compare';
          } else if (isEliminated) {
            cls = 'ds-card ds-card-eliminated';
          }

          if (isBinarySearch) {
            if (idx === mid) pointerTag = '<span style="position:absolute; top:-18px; font-size:0.68rem; font-weight:900; color:var(--accent-amber);">▲ MID</span>';
            else if (idx === low) pointerTag = '<span style="position:absolute; top:-18px; font-size:0.68rem; font-weight:900; color:var(--accent-green);">▲ LOW</span>';
            else if (idx === high) pointerTag = '<span style="position:absolute; top:-18px; font-size:0.68rem; font-weight:900; color:var(--accent-rose);">▲ HIGH</span>';
          } else if (isLinearSearch && idx === iVal) {
            pointerTag = '<span style="position:absolute; top:-18px; font-size:0.68rem; font-weight:900; color:var(--accent-rose);">▼ i</span>';
          }

          return `
            <div class="${cls}" title="Index ${idx}: value ${escapeHtml(it.display)}">
              ${pointerTag}
              <span>${escapeHtml(it.display)}</span>
              ${check}
            </div>
          `;
        }).join('');

        // 3. Comparison Connector Bracket
        let arcHtml = '';
        if (activeIdx !== null && activeIdx >= 0 && activeIdx < n) {
          const xPos = activeIdx * colWidth + cardCenter;
          const curVal = items[activeIdx].value !== undefined ? items[activeIdx].value : items[activeIdx].display;
          let badgeText = '';

          if (isBinarySearch) {
            if (curVal === target) badgeText = 'MATCH: arr[mid] == target';
            else if (curVal < target) badgeText = `arr[${activeIdx}] (${curVal}) &lt; ${target} ➔ low = mid + 1`;
            else badgeText = `arr[${activeIdx}] (${curVal}) &gt; ${target} ➔ high = mid - 1`;
          } else if (isLinearSearch) {
            if (curVal === target) badgeText = 'MATCH: arr[i] == target';
            else badgeText = `arr[${activeIdx}] (${curVal}) &ne; ${target} (scan next)`;
          }

          arcHtml = `
            <div class="ds-bubble-arc-wrap" style="height: 52px; margin-left: 106px;">
              <svg class="ds-bubble-arc-svg ds-animated-arc" viewBox="0 0 600 52" style="width:600px; height:52px;">
                <!-- Bracket connector pointing UP into inspected card -->
                <path d="M ${xPos} 36 L ${xPos} 10" fill="none" stroke="#0284c7" stroke-width="2.6" />
                <polygon points="${xPos - 5},12 ${xPos + 5},12 ${xPos},4" fill="#0284c7" />
              </svg>
              <div class="ds-arc-badge" style="left: ${xPos}px; top: 38px; transform: translate(-50%, 0); white-space: nowrap; font-size: 0.78rem; font-weight: 800; background: var(--bg-surface-raised); border: 1px solid var(--border-color); padding: 3px 9px; border-radius: 4px; box-shadow: 0 2px 6px rgba(0,0,0,0.15);">
                <span>${badgeText}</span>
              </div>
            </div>
          `;
        }

        // 4. Assemble the Horizontal Matrix View
        container.innerHTML = `
          <div class="ds-bubble-container">
            ${targetPillHtml}
            <div class="ds-bubble-matrix" style="min-width: 580px;">
              <div class="ds-bubble-header-row">
                <div class="ds-bubble-col-label">Index</div>
                <div class="ds-bubble-indices">
                  ${indicesHtml}
                </div>
              </div>

              <div class="ds-bubble-row active-row" style="padding-top: 18px;">
                <div class="ds-bubble-row-inner">
                  <div class="ds-bubble-iter-label">
                    <span>${isBinarySearch ? 'Window' : (isLinearSearch ? 'Scan' : 'Array')}</span>
                    <span style="font-size: 0.95rem; font-weight: 900;">${isBinarySearch ? `mid=${mid !== null ? mid : '?'}` : (isLinearSearch ? `i=${iVal !== null ? iVal : '?'}` : '0..n-1')}</span>
                    <span class="ds-active-step-tag">ACTIVE</span>
                  </div>
                  <div class="ds-bubble-cards-row">${cards}</div>
                </div>
                ${arcHtml}
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 12px; font-size:0.74rem; color:var(--text-muted); font-style:italic;">
              <span style="display:inline-flex; align-items:center; gap:4px;">${typeof Icons !== 'undefined' ? Icons.get('barChart', 'ui-icon-xs') : ''} Horizontal Card Matrix Visualizer</span>
              <span>Use step controls or Space to advance through the search</span>
            </div>
          </div>
        `;
      }

      function renderStackDS(snap, vars, container, statusSummary, badge, complexity) {
        const stackObj = vars.stack || Object.values(vars).find(v => v.type === 'list');
        const items = (stackObj && stackObj.value) ? stackObj.value : [];
        const tosVal = items.length > 0 ? items[items.length - 1].display : 'EMPTY';

        if (badge) badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('stack', 'ui-icon-xs icon-amber') : ''} Stack (LIFO)`;
        if (statusSummary) {
          statusSummary.innerHTML = `Top of Stack (TOS): <strong style="color:var(--accent-amber);">${tosVal}</strong> | Depth: <strong>${items.length}</strong> items | Underflow: <span style="color:${items.length === 0 ? 'var(--accent-rose)' : 'var(--accent-green)'}; font-weight:bold;">${items.length === 0 ? 'YES' : 'NO'}</span>`;
        }
        if (complexity) {
          complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Stack (LIFO):</strong> Last-In, First-Out linear structure. Push operation: <code>stack.append(val)</code> [O(1)]. Pop operation: <code>stack.pop()</code> [O(1)]. Top peek: <code>stack[-1]</code>. Trying to pop an empty stack causes <strong>Underflow (IndexError)</strong>.`;
        }

        let html = `
          <div class="ds-stack-stage">
            <div style="font-size: 0.74rem; font-weight: 800; color: var(--accent-purple); letter-spacing: 0.5px;">
              ▲ OPEN BUCKET TOP (Insertions &amp; Deletions happen here)
            </div>
            <div class="ds-stack-beaker">
              <div class="ds-stack-beaker-base">
                <span>SPRING BASE: stack[0] (Bottom of Stack)</span>
              </div>`;

        if (items.length === 0) {
          html += `
            <div style="color: var(--text-muted); font-size: 0.8rem; text-align: center; padding: 24px;">
              (Stack is empty - Underflow condition)
            </div>`;
        } else {
          items.forEach((it, idx) => {
            const isTop = idx === items.length - 1;
            html += `
              <div class="ds-stack-item ${isTop ? 'is-top' : ''}">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span>${typeof Icons !== 'undefined' ? Icons.get('stack', 'ui-icon-xs icon-amber') : ''}</span>
                  <span>${escapeHtml(it.display)}</span>
                </div>
                <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: normal;">
                  Slot #${idx} ${isTop ? '(TOS)' : ''}
                </span>
                ${isTop ? '<div class="ds-tos-pointer">◄ TOP OF STACK (stack[-1])</div>' : ''}
              </div>`;
          });
        }

        html += `
            </div>
          </div>`;
        container.innerHTML = html;
      }

      function renderQueueDS(snap, vars, container, statusSummary, badge, complexity) {
        const queueObj = vars.queue || Object.values(vars).find(v => v.type === 'list');
        const items = (queueObj && queueObj.value) ? queueObj.value : [];
        const frontVal = items.length > 0 ? items[0].display : 'EMPTY';
        const rearVal = items.length > 0 ? items[items.length - 1].display : 'EMPTY';

        if (badge) badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('queue', 'ui-icon-xs icon-blue') : ''} Queue (FIFO)`;
        if (statusSummary) {
          statusSummary.innerHTML = `FRONT (Dequeue): <strong style="color:var(--accent-green);">${frontVal}</strong> | REAR (Enqueue): <strong style="color:var(--accent-purple);">${rearVal}</strong> | Length: <strong>${items.length}</strong>`;
        }
        if (complexity) {
          complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Queue (FIFO):</strong> First-In, First-Out linear structure. Enqueue (insert at REAR): <code>queue.append(val)</code>. Dequeue (remove from FRONT): <code>queue.pop(0)</code>. Deleting from an empty queue causes <strong>Underflow (IndexError)</strong>.`;
        }

        let html = `
          <div class="ds-queue-stage">
            <div style="display: flex; justify-content: space-between; width: 100%; max-width: 520px; font-size: 0.74rem; font-weight: 800; color: var(--text-muted);">
              <span style="color: var(--accent-green);">◄ FRONT (Exit / Dequeue pop(0))</span>
              <span style="color: var(--accent-purple);">REAR (Entry / Enqueue append) ◄</span>
            </div>
            <div class="ds-queue-belt">`;

        if (items.length === 0) {
          html += `
            <div style="color: var(--text-muted); font-size: 0.8rem; text-align: center; padding: 20px; width: 100%;">
              (Queue is empty - Underflow condition)
            </div>`;
        } else {
          items.forEach((it, idx) => {
            const isFront = idx === 0;
            const isRear = idx === items.length - 1;
            html += `
              <div class="ds-queue-cell ${isFront ? 'is-front' : ''} ${isRear ? 'is-rear' : ''}">
                <div style="font-size: 0.68rem; font-weight: 800; color: ${isFront ? 'var(--accent-green)' : (isRear ? 'var(--accent-purple)' : 'var(--text-muted)')};">
                  ${isFront ? 'FRONT [0]' : (isRear ? `REAR [${idx}]` : `[${idx}]`)}
                </div>
                <span>${escapeHtml(it.display)}</span>
              </div>`;
          });
        }

        html += `
            </div>
          </div>`;
        container.innerHTML = html;
      }

      function renderGraphDS(snap, vars, container, statusSummary, badge, complexity) {
        function extractGraphFromObj(gVal) {
          if (!gVal) return null;
          if (gVal.adj_list && gVal.adj_list.value) {
            const rawAdj = gVal.adj_list.value;
            const converted = {};
            for (const [k, v] of Object.entries(rawAdj)) {
              converted[k] = (v.value || []).map(item => (item.value !== undefined ? String(item.value) : String(item)));
            }
            return converted;
          } else if (gVal.vertices && gVal.vertices.value) {
            const rawVerts = gVal.vertices.value;
            const converted = {};
            for (const [k, v] of Object.entries(rawVerts)) {
              let nbs = [];
              if (v && v.value && v.value.neighbors && v.value.neighbors.value) {
                nbs = v.value.neighbors.value.map(nb => {
                  if (nb && nb.value && nb.value.name) return String(nb.value.name.value !== undefined ? nb.value.name.value : nb.value.name);
                  if (nb && nb.name) return String(nb.name);
                  return nb.display ? String(nb.display).replace(/<Node instance.*>/, '').trim() : String(nb);
                }).filter(Boolean);
              }
              converted[k] = nbs;
            }
            return converted;
          }
          return null;
        }

        let graphObj = vars.graph ? (vars.graph.value || {}) : (snap.globals && snap.globals.graph ? (snap.globals.graph.value || {}) : {});
        // If graph is encapsulated in a Graph instance (g.vertices or g.adj_list):
        if (Object.keys(graphObj).length === 0) {
          const gInstance = vars.g || (snap.globals && snap.globals.g) || vars.self || (snap.globals && snap.globals.self);
          const fromInst = extractGraphFromObj(gInstance ? gInstance.value : null);
          if (fromInst) graphObj = fromInst;
        }

        const codeText = (getCodeInput() && getCodeInput().value) ? getCodeInput().value : '';

        // Determine if program represents a 6-node tree (A..F) or 8-node tree (0..7)
        const isStandard6NodeTree = (codeText.includes("'A'") || codeText.includes('"A"')) &&
                                    (codeText.includes('add_edge') || codeText.includes('Node') || codeText.includes('Graph') || codeText.includes('bfs') || codeText.includes('dfs'));
        const isStandard8NodeTree = (codeText.includes("'0':") || codeText.includes("0:") || codeText.includes("'7'")) &&
                                    (codeText.includes('graph =') || codeText.includes('bfs') || codeText.includes('dfs'));

        // Scan all snapshots in the trace to find the fullest graph object
        let fullTraceGraph = null;
        const allSnaps = (typeof UI !== 'undefined' && UI.getSnapshots) ? UI.getSnapshots() : (window.snapshots || []);
        if (allSnaps && allSnaps.length > 0) {
          for (let i = allSnaps.length - 1; i >= 0; i--) {
            const s = allSnaps[i];
            const sVars = Object.assign({}, s.globals || {}, s.vars || {});
            const gCand = sVars.graph ? (sVars.graph.value || {}) : null;
            if (gCand && Object.keys(gCand).length > (fullTraceGraph ? Object.keys(fullTraceGraph).length : 0)) {
              fullTraceGraph = gCand;
            }
            const inst = sVars.g || (s.globals && s.globals.g) || sVars.self || (s.globals && s.globals.self);
            const extracted = extractGraphFromObj(inst ? inst.value : null);
            if (extracted && Object.keys(extracted).length > (fullTraceGraph ? Object.keys(fullTraceGraph).length : 0)) {
              fullTraceGraph = extracted;
            }
          }
        }

        // Standard static topologies as baseline reference
        const TREE_6_DEFAULT = { 'A': ['B', 'C'], 'B': ['D', 'E'], 'C': ['F'], 'D': [], 'E': [], 'F': [] };
        const TREE_8_DEFAULT = { '0': ['1', '2', '3'], '1': ['4', '5'], '2': ['6'], '3': ['7'], '4': [], '5': [], '6': [], '7': [] };

        let referenceGraph = fullTraceGraph;
        if (!referenceGraph || Object.keys(referenceGraph).length < (isStandard6NodeTree ? 6 : (isStandard8NodeTree ? 8 : 1))) {
          if (isStandard6NodeTree) referenceGraph = TREE_6_DEFAULT;
          else if (isStandard8NodeTree) referenceGraph = TREE_8_DEFAULT;
        }

        // If graphObj is empty or incomplete during building phase, populate full graph topology
        if (referenceGraph && Object.keys(referenceGraph).length > Object.keys(graphObj).length) {
          graphObj = Object.assign({}, referenceGraph, graphObj);
          for (const [k, v] of Object.entries(referenceGraph)) {
            if (!graphObj[k] || graphObj[k].length === 0) {
              graphObj[k] = v;
            }
          }
        }

        const nodeKeys = Object.keys(graphObj);

        if (nodeKeys.length === 0) {
          container.innerHTML = `
            <div style="color: var(--text-muted); text-align: center; padding: 30px;">
              [ No graph adjacency list found in memory ]
            </div>`;
          return;
        }

        const extractName = (item) => {
          if (item === null || item === undefined) return '';
          if (typeof item === 'object') {
            if (item.value && typeof item.value === 'object' && item.value.name) {
              return extractName(item.value.name);
            }
            if (item.name) return extractName(item.name);
            if (item.value !== undefined && typeof item.value !== 'object') return String(item.value);
            if (item.display) return String(item.display);
          }
          return String(item);
        };

        let visitedList = vars.visited ? (vars.visited.value || []).map(extractName).filter(Boolean) : [];
        if (visitedList.length === 0 && vars.traversal_order && vars.traversal_order.value) {
          visitedList = vars.traversal_order.value.map(extractName).filter(Boolean);
        }
        if (visitedList.length === 0 && vars.result) {
          const rVal = vars.result.value !== undefined ? vars.result.value : vars.result;
          visitedList = (Array.isArray(rVal) ? rVal : [rVal]).map(extractName).filter(Boolean);
        }
        if (visitedList.length === 0 && vars.res) {
          const rVal = vars.res.value !== undefined ? vars.res.value : vars.res;
          visitedList = (Array.isArray(rVal) ? rVal : [rVal]).map(extractName).filter(Boolean);
        }
        if (visitedList.length === 0 && snap.globals && snap.globals.result) {
          const rVal = snap.globals.result.value !== undefined ? snap.globals.result.value : snap.globals.result;
          visitedList = (Array.isArray(rVal) ? rVal : [rVal]).map(extractName).filter(Boolean);
        }
        if (visitedList.length === 0 && snap.output && snap.output.length > 0) {
          for (let oi = snap.output.length - 1; oi >= 0; oi--) {
            const lineStr = String(snap.output[oi]);
            if (lineStr.includes('->')) {
              const parts = lineStr.split('->').map(s => s.trim()).filter(s => nodeKeys.includes(s));
              if (parts.length > 0) { visitedList = parts; break; }
            } else if (lineStr.startsWith('[') && lineStr.endsWith(']')) {
              try {
                const arr = JSON.parse(lineStr.replace(/'/g, '"'));
                if (Array.isArray(arr) && arr.length > 0) {
                  const filtered = arr.map(String).filter(s => nodeKeys.includes(s));
                  if (filtered.length > 0) { visitedList = filtered; break; }
                }
              } catch(e) {}
            }
          }
        }
        if (visitedList.length === 0 && snap.step > 2) {
          const snaps = (typeof UI !== 'undefined' && UI.getSnapshots) ? UI.getSnapshots() : (window.snapshots || []);
          const curIdx = (typeof UI !== 'undefined' && UI.getCurrentIndex) ? UI.getCurrentIndex() : (window.currentStep || 0);
          for (let si = Math.min(curIdx, snaps.length - 1); si >= 0; si--) {
            const prevSnap = snaps[si];
            if (!prevSnap) continue;
            const prevVars = Object.assign({}, prevSnap.globals || {}, prevSnap.vars || {});
            if (prevVars.visited && prevVars.visited.value && prevVars.visited.value.length > 0) {
              const cand = prevVars.visited.value.map(extractName).filter(n => nodeKeys.includes(n));
              if (cand.length > 0) { visitedList = cand; break; }
            } else if (prevVars.traversal_order && prevVars.traversal_order.value && prevVars.traversal_order.value.length > 0) {
              const cand = prevVars.traversal_order.value.map(extractName).filter(n => nodeKeys.includes(n));
              if (cand.length > 0) { visitedList = cand; break; }
            }
          }
        }
        visitedList = visitedList.filter(n => nodeKeys.includes(n));

        let queueList = vars.queue ? (vars.queue.value || []).map(extractName).filter(Boolean) : [];
        if (queueList.length === 0 && vars.stack && vars.stack.value) {
          queueList = vars.stack.value.map(extractName).filter(Boolean);
        }

        let activeCallStackNodes = [];
        if (snap && snap.callStack && snap.callStack.length > 0) {
          snap.callStack.forEach(f => {
            if (f.args && f.args.node) activeCallStackNodes.push(extractName(f.args.node));
            else if (f.locals && f.locals.node) activeCallStackNodes.push(extractName(f.locals.node));
            else if (f.args && f.args.start_node) activeCallStackNodes.push(extractName(f.args.start_node));
          });
        }
        if (activeCallStackNodes.length === 0 && vars.stack && vars.stack.value) {
          activeCallStackNodes = vars.stack.value.map(extractName).filter(Boolean);
        }

        const activeNode = vars.current_node ? extractName(vars.current_node) : (vars.node !== undefined ? extractName(vars.node) : (vars.start_name !== undefined ? extractName(vars.start_name) : (vars.start_node !== undefined ? extractName(vars.start_node) : (vars.start !== undefined ? extractName(vars.start) : null))));
        if (activeCallStackNodes.length === 0 && activeNode) {
          activeCallStackNodes.push(activeNode);
        }

        const isDfsAlgo = codeText.includes('def dfs') || codeText.includes('dfs(') || (snap.stmt && snap.stmt.includes('dfs')) || (vars.queue === undefined && (vars.node !== undefined || codeText.includes('DFS')));
        const isComplete = (visitedList.length === nodeKeys.length && nodeKeys.length > 0 && (queueList.length === 0 || (isDfsAlgo && activeCallStackNodes.length <= 1))) ||
                           (snap.stmt && (snap.stmt.includes('print') || snap.stmt.includes('result =')) && (vars.result || (snap.globals && snap.globals.result)) && snap.step > 2);

        if (badge) badge.innerHTML = isDfsAlgo
          ? `${typeof Icons !== 'undefined' ? Icons.get('tree', 'ui-icon-xs icon-emerald') : ''} Graph DFS (Depth-First Search)`
          : `${typeof Icons !== 'undefined' ? Icons.get('workflow', 'ui-icon-xs icon-purple') : ''} Graph BFS (Breadth-First Search)`;
        if (statusSummary) {
          const displayActive = isComplete ? `Complete (${visitedList[visitedList.length - 1]})` : (activeNode || (visitedList.length ? visitedList[visitedList.length - 1] : 'None'));
          const frontierLabel = isDfsAlgo 
            ? (isComplete ? 'Call Stack: <strong>Unwound (Complete)</strong>' : (activeCallStackNodes.length ? `Call Stack: <strong>[${activeCallStackNodes.join(' ➔ ')}]</strong>` : 'Call Stack Traversal'))
            : (isComplete ? 'Queue Frontier: <strong>Empty (Complete)</strong>' : `Queue Frontier: <strong>[${queueList.join(', ')}]</strong>`);
          statusSummary.innerHTML = `Active Node: <strong style="color:${isComplete ? 'var(--accent-green)' : 'var(--accent-amber)'};">${escapeHtml(displayActive)}</strong> | Visited: <strong>${visitedList.length}/${nodeKeys.length}</strong> | ${frontierLabel}`;
        }
        if (complexity) {
          if (isDfsAlgo) {
            complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Graph DFS (Depth-First Search):</strong> Traverses deep along each branch before backtracking using recursion / Stack (LIFO). Time: <strong>O(V + E)</strong>. Space: <strong>O(V)</strong>.`;
          } else {
            complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Graph BFS (Breadth-First Search):</strong> Traverses level-by-level layer-wise using a FIFO Queue to discover nearest neighbors first. Time: <strong>O(V + E)</strong>. Space: <strong>O(V)</strong>.`;
          }
        }

        const viewTabs = `
          <div class="ds-graph-view-selector">
            <div style="font-size:0.84rem; font-weight:800; color:var(--text-main); display:flex; align-items:center; gap:8px;">
              <span style="display:inline-flex; align-items:center; gap:6px;">${typeof Icons !== 'undefined' ? Icons.get('tree', 'ui-icon-xs icon-emerald') : ''} Graph Traversal Visualizer</span>
              <span style="font-size:0.72rem; color:var(--text-muted); font-weight:normal;">(Level-Order &amp; Depth-First Tree Traversal)</span>
            </div>
            <div class="ds-bubble-view-btn-group">
              <button class="ds-bubble-view-btn ${graphDSViewMode === 'live' ? 'active' : ''}" onclick="window.__setGraphView('live')" style="display:inline-flex; align-items:center; gap:5px;">${typeof Icons !== 'undefined' ? Icons.get('play', 'ui-icon-xs') : ''} Interactive Stepping</button>
              <button class="ds-bubble-view-btn ${graphDSViewMode === 'compare' ? 'active' : ''}" onclick="window.__setGraphView('compare')" style="display:inline-flex; align-items:center; gap:5px;">${typeof Icons !== 'undefined' ? Icons.get('workflow', 'ui-icon-xs') : ''} BFS vs DFS Comparison</button>
            </div>
          </div>
        `;

        if (graphDSViewMode === 'compare') {
          container.innerHTML = `
            <div class="ds-graph-tree-container">
              ${viewTabs}

              <!-- Interactive Traversal Animation Controller -->
              <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; padding:8px 12px; background:var(--bg-surface-raised); border-radius:var(--radius-sm); border:1px solid var(--border-color);">
                <div style="display:flex; align-items:center; gap:6px;">
                  <button id="btn-play-graph-sim" class="btn" onclick="window.__toggleGraphSim()" style="padding: 5px 12px; font-size: 0.8rem; background: var(--accent-blue); color: #fff; font-weight: 800; border-radius: 4px; cursor: pointer; display:inline-flex; align-items:center; gap:5px;">
                    ${typeof Icons !== 'undefined' ? Icons.get('play', 'ui-icon-xs') : ''} Play Animation
                  </button>
                  <button id="btn-step-prev-graph-sim" class="btn" onclick="window.__stepGraphSim(-1)" style="padding: 5px 8px; font-size: 0.8rem; background: var(--bg-surface); border: 1px solid var(--border-color); color: var(--text-main); font-weight: 700; border-radius: 4px; cursor: pointer; display:inline-flex; align-items:center; gap:4px;" title="Step backward">
                    ${typeof Icons !== 'undefined' ? Icons.get('chevronLeft', 'ui-icon-xs') : ''} Back
                  </button>
                  <button id="btn-step-next-graph-sim" class="btn" onclick="window.__stepGraphSim(1)" style="padding: 5px 8px; font-size: 0.8rem; background: var(--bg-surface); border: 1px solid var(--border-color); color: var(--text-main); font-weight: 700; border-radius: 4px; cursor: pointer; display:inline-flex; align-items:center; gap:4px;" title="Step forward">
                    ${typeof Icons !== 'undefined' ? Icons.get('chevronRight', 'ui-icon-xs') : ''} Next
                  </button>
                  <button id="btn-reset-graph-sim" class="btn" onclick="window.__resetGraphSim()" style="padding: 5px 8px; font-size: 0.8rem; background: var(--bg-surface); border: 1px solid var(--border-color); color: var(--text-muted); font-weight: 700; border-radius: 4px; cursor: pointer; display:inline-flex; align-items:center; gap:4px;">
                    ${typeof Icons !== 'undefined' ? Icons.get('rotateCcw', 'ui-icon-xs') : ''} Reset
                  </button>
                </div>
                <span id="graph-sim-status" style="font-size: 0.76rem; color: var(--text-muted); font-weight: 600;">
                  Click Play or Next to watch animated traversal with active backtracking!
                </span>
              </div>

              <div class="ds-graph-split-wrapper">
                <!-- BFS Side -->
                <div class="ds-graph-single-wrapper">
                  <div style="font-size: 1.35rem; font-weight: 900; color: #0284c7; margin-bottom: 6px; letter-spacing: 0.5px; display: flex; align-items: center; justify-content: space-between; width: 100%;">
                    <div style="display: flex; align-items: center; gap: 6px;">
                      <span>BFS</span>
                      <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: normal;">(Layer Scan &amp; Return Flow)</span>
                    </div>
                    <span style="font-size: 0.72rem; font-weight: 700; color: #0284c7; background: rgba(2, 132, 199, 0.1); border: 1px solid rgba(2, 132, 199, 0.3); padding: 2px 8px; border-radius: 4px;">Queue (FIFO)</span>
                  </div>
                  <div class="ds-graph-stage-layout">
                    <div id="bfs-tree-mount" class="ds-tree-mount-wrap">
                      ${generateTreeSvg('bfs', nodeKeys.includes('A') ? ['A','B','C','D','E','F'] : ['0','1','2','3','4','5','6','7'], null, [], false, { forward: [], backtrack: [] }, nodeKeys)}
                    </div>
                    <div id="bfs-queue-mount" class="ds-structure-mount-wrap">
                      ${renderBfsQueueTracker(nodeKeys.includes('A') ? BFS_SIM_FRAMES_6[0] : BFS_SIM_FRAMES[0])}
                    </div>
                  </div>
                  <div class="ds-tree-output-banner">
                    <span>Output - </span>
                    <span id="bfs-output-banner-val" style="color: var(--accent-green); font-family: var(--font-mono); font-size: 1.05rem;">${nodeKeys.includes('A') ? 'A -> B -> C -> D -> E -> F' : '0, 1, 2, 3, 4, 5, 6, 7'}</span>
                  </div>
                </div>

                <!-- Center VS Divider -->
                <div class="ds-graph-vs-divider">
                  <div class="ds-graph-vs-line"></div>
                  <div class="ds-graph-vs-badge">VS</div>
                </div>

                <!-- DFS Side -->
                <div class="ds-graph-single-wrapper">
                  <div style="font-size: 1.35rem; font-weight: 900; color: #a855f7; margin-bottom: 6px; letter-spacing: 0.5px; display: flex; align-items: center; justify-content: space-between; width: 100%;">
                    <div style="display: flex; align-items: center; gap: 6px;">
                      <span class="ds-dfs-header-title" style="color: #a855f7;">DFS</span>
                      <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: normal;">(Depth Dive &amp; Backtrack)</span>
                    </div>
                    <span style="font-size: 0.72rem; font-weight: 700; color: #a855f7; background: rgba(168, 85, 247, 0.1); border: 1px solid rgba(168, 85, 247, 0.3); padding: 2px 8px; border-radius: 4px;">Call Stack (LIFO)</span>
                  </div>
                  <div class="ds-graph-stage-layout">
                    <div id="dfs-tree-mount" class="ds-tree-mount-wrap">
                      ${generateTreeSvg('dfs', nodeKeys.includes('A') ? ['A','B','D','E','C','F'] : ['0','1','4','5','2','6','3','7'], null, [], false, { forward: [], backtrack: [] }, nodeKeys)}
                    </div>
                    <div id="dfs-stack-mount" class="ds-structure-mount-wrap">
                      ${renderDfsStackTracker(nodeKeys.includes('A') ? DFS_SIM_FRAMES_6[0] : DFS_SIM_FRAMES[0])}
                    </div>
                  </div>
                  <div class="ds-tree-output-banner">
                    <span>Output - </span>
                    <span id="dfs-output-banner-val" style="color: var(--accent-green); font-family: var(--font-mono); font-size: 1.05rem;">${nodeKeys.includes('A') ? 'A, B, D, E, C, F' : '0, 1, 4, 5, 2, 6, 3, 7'}</span>
                  </div>
                </div>
              </div>
            </div>
          `;
          return;
        }

        // Live Interactive Stepping Mode:
        const isTreeGraph8 = isStandard8NodeTree || (nodeKeys.length === 8 && nodeKeys.includes('0') && nodeKeys.includes('7'));
        const isTreeGraph6 = isStandard6NodeTree || (nodeKeys.includes('A') && (nodeKeys.includes('B') || nodeKeys.includes('C') || nodeKeys.length >= 1));
        const isTreeGraph = isTreeGraph8 || isTreeGraph6;

        // Determine live active edges (both forward and backtracking):
        const liveEdges = { forward: [], backtrack: [] };
        if (isTreeGraph8) {
          if (isDfsAlgo) {
            // DFS live edge detection (0..7):
            if (activeNode === '1') {
              if (visitedList.includes('5')) liveEdges.backtrack.push('dfs-back-5-1');
              else if (visitedList.includes('4')) liveEdges.backtrack.push('dfs-back-4-1');
              else liveEdges.forward.push('dfs-0-1');
            } else if (activeNode === '4') {
              liveEdges.forward.push('dfs-1-4');
            } else if (activeNode === '5') {
              liveEdges.forward.push('dfs-1-5');
            } else if (activeNode === '2') {
              if (visitedList.includes('6')) liveEdges.backtrack.push('dfs-back-6-2');
              else liveEdges.forward.push('dfs-0-2');
            } else if (activeNode === '6') {
              liveEdges.forward.push('dfs-2-6');
            } else if (activeNode === '3') {
              if (visitedList.includes('7')) liveEdges.backtrack.push('dfs-back-7-3');
              else liveEdges.forward.push('dfs-0-3');
            } else if (activeNode === '7') {
              liveEdges.forward.push('dfs-3-7');
            } else if (activeNode === '0') {
              if (visitedList.includes('3')) liveEdges.backtrack.push('dfs-back-3-0');
              else if (visitedList.includes('2')) liveEdges.backtrack.push('dfs-back-2-0');
              else if (visitedList.includes('1')) liveEdges.backtrack.push('dfs-back-1-0');
            }
          } else {
            // BFS live edge detection (0..7):
            if (activeNode === '1') liveEdges.forward.push('bfs-0-1');
            else if (activeNode === '2') liveEdges.forward.push('bfs-1-2', 'bfs-0-2');
            else if (activeNode === '3') liveEdges.forward.push('bfs-2-3', 'bfs-0-3');
            else if (activeNode === '4') {
              liveEdges.forward.push('bfs-1-4', 'bfs-3-4');
              if (visitedList.includes('4')) liveEdges.backtrack.push('bfs-back-4-1');
            } else if (activeNode === '5') {
              liveEdges.forward.push('bfs-1-5', 'bfs-4-5');
              if (visitedList.includes('5')) liveEdges.backtrack.push('bfs-back-5-1');
            } else if (activeNode === '6') {
              liveEdges.forward.push('bfs-2-6', 'bfs-5-6');
              if (visitedList.includes('6')) liveEdges.backtrack.push('bfs-back-6-2');
            } else if (activeNode === '7') {
              liveEdges.forward.push('bfs-3-7', 'bfs-6-7');
              if (visitedList.includes('7')) liveEdges.backtrack.push('bfs-back-7-3');
            }

            // If BFS has finished visiting or queue is empty:
            if (visitedList.length === 8 || (queueList.length === 0 && visitedList.length >= 4)) {
              liveEdges.backtrack.push('bfs-back-4-1', 'bfs-back-5-1', 'bfs-back-6-2', 'bfs-back-7-3', 'bfs-back-1-0', 'bfs-back-2-0', 'bfs-back-3-0');
            }
          }
        } else if (isTreeGraph6) {
          if (isDfsAlgo) {
            // DFS live edge detection for 6-node OOP tree (A, B, C, D, E, F):
            const currNeighbor = vars.neighbor !== undefined ? extractName(vars.neighbor) : null;
            const stmtStr = String(snap.stmt || '');
            const isRetStmt = stmtStr.includes('_dfs_util') || stmtStr.includes('dfs(') || (snap.line === 19 || snap.line === 417);
            const isRet = currNeighbor && visitedList.includes(currNeighbor) && isRetStmt;

            if (activeNode === 'B') {
              if (isRet && currNeighbor === 'D') {
                liveEdges.backtrack.push('dfs-back-D-B');
              } else if (isRet && currNeighbor === 'E') {
                liveEdges.backtrack.push('dfs-back-E-B');
              } else if (visitedList.includes('E')) {
                liveEdges.backtrack.push('dfs-back-E-B');
              } else if (visitedList.includes('D') && currNeighbor !== 'E') {
                liveEdges.backtrack.push('dfs-back-D-B');
              } else {
                liveEdges.forward.push('dfs-A-B');
              }
            } else if (activeNode === 'D') {
              liveEdges.forward.push('dfs-B-D');
            } else if (activeNode === 'E') {
              liveEdges.forward.push('dfs-B-E');
            } else if (activeNode === 'C') {
              if (isRet && currNeighbor === 'F') {
                liveEdges.backtrack.push('dfs-back-F-C');
              } else if (visitedList.includes('F')) {
                liveEdges.backtrack.push('dfs-back-F-C');
              } else {
                liveEdges.forward.push('dfs-A-C');
              }
            } else if (activeNode === 'F') {
              liveEdges.forward.push('dfs-C-F');
            } else if (activeNode === 'A') {
              if (isRet && currNeighbor === 'C') {
                liveEdges.backtrack.push('dfs-back-C-A');
              } else if (isRet && currNeighbor === 'B') {
                liveEdges.backtrack.push('dfs-back-B-A');
              } else if (visitedList.includes('F') || (visitedList.includes('C') && visitedList.length >= 6)) {
                liveEdges.backtrack.push('dfs-back-C-A');
              } else if (visitedList.includes('E') && !visitedList.includes('C')) {
                liveEdges.backtrack.push('dfs-back-B-A');
              }
            }
          } else {
            // BFS live edge detection for 6-node tree (A..F):
            if (activeNode === 'B') liveEdges.forward.push('bfs-A-B');
            else if (activeNode === 'C') liveEdges.forward.push('bfs-A-C');
            else if (activeNode === 'D') {
              liveEdges.forward.push('bfs-B-D');
              if (visitedList.includes('D')) liveEdges.backtrack.push('bfs-back-D-B');
            } else if (activeNode === 'E') {
              liveEdges.forward.push('bfs-B-E');
              if (visitedList.includes('E')) liveEdges.backtrack.push('bfs-back-E-B');
            } else if (activeNode === 'F') {
              liveEdges.forward.push('bfs-C-F');
              if (visitedList.includes('F')) liveEdges.backtrack.push('bfs-back-F-C');
            }

            if (visitedList.length === 6 || (queueList.length === 0 && visitedList.length >= 4)) {
              liveEdges.backtrack.push('bfs-back-D-B', 'bfs-back-E-B', 'bfs-back-B-A', 'bfs-back-F-C', 'bfs-back-C-A');
            }
          }
        }

        const isBacktrackLive = liveEdges.backtrack.length > 0;
        const renderedSvg = isTreeGraph 
          ? generateTreeSvg(isDfsAlgo ? 'dfs' : 'bfs', visitedList, activeNode, queueList, true, liveEdges, nodeKeys, isComplete)
          : generateGenericGraphSvg(nodeKeys, graphObj, visitedList, activeNode, queueList);

        const sep = (codeText.includes(" -> ") || codeText.includes(' -> ')) ? ' -> ' : ', ';
        const currentOutput = visitedList.length > 0 ? visitedList.join(sep) : '(Starting traversal...)';

        const trackerHtml = isDfsAlgo
          ? renderDfsStackTracker({
              stack: activeCallStackNodes,
              active: activeNode,
              isBacktracking: isBacktrackLive,
              isComplete: isComplete
            })
          : renderBfsQueueTracker({
              queue: queueList,
              enqueued: activeNode ? (graphObj[activeNode] ? (graphObj[activeNode].value || graphObj[activeNode] || []).map(v => v.value !== undefined ? String(v.value) : String(v)).filter(n => !visitedList.includes(n)) : []) : [],
              dequeued: activeNode,
              isBacktracking: isBacktrackLive,
              isComplete: isComplete,
              nodeCount: nodeKeys.length
            });

        container.innerHTML = `
          <div class="ds-graph-tree-container">
            ${viewTabs}
            <div class="ds-graph-single-wrapper">
              <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; margin-bottom: 6px; width: 100%;">
                <div style="font-size: 1.25rem; font-weight: 900; color: ${isDfsAlgo ? '#a855f7' : '#0284c7'};">
                  ${isDfsAlgo ? 'DFS Traversal Execution (Depth Dive &amp; Backtrack)' : 'BFS Traversal Execution (Layer Scan &amp; Return Flow)'}
                </div>
                ${isBacktrackLive ? `
                  <div style="background: rgba(245, 158, 11, 0.18); border: 1px solid #f59e0b; color: #f59e0b; padding: 3px 10px; border-radius: 4px; font-size: 0.78rem; font-weight: 800; display: flex; align-items: center; gap: 5px;">
                    <span>↩️</span><span>BACKTRACKING ACTIVE</span>
                  </div>
                ` : ''}
              </div>
              <div class="ds-graph-stage-layout">
                <div class="ds-tree-mount-wrap">
                  ${renderedSvg}
                </div>
                <div class="ds-structure-mount-wrap">
                  ${trackerHtml}
                </div>
              </div>
              <div class="ds-tree-output-banner">
                <span>Output - </span>
                <span style="color: var(--accent-green); font-family: var(--font-mono); font-size: 1.05rem;">${escapeHtml(currentOutput)}</span>
              </div>
            </div>
          </div>
        `;
      }

      function renderBfsQueueTracker(frame) {
        const queue = (frame && frame.queue) || [];
        const enqueued = (frame && frame.enqueued) || [];
        const dequeued = (frame && frame.dequeued !== undefined) ? frame.dequeued : null;
        const isBacktracking = frame && frame.isBacktracking;
        const isComplete = frame && frame.isComplete;
        const nodeCount = (frame && frame.nodeCount) || 6;

        let actionHtml = '';
        if (isComplete) {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag" style="border-color:#16a34a; color:#16a34a; background:rgba(22,163,74,0.15); font-weight:800; display:inline-flex; align-items:center; gap:4px;">${typeof Icons !== 'undefined' ? Icons.get('checkCircle', 'ui-icon-xs icon-emerald') : ''} Traversal Complete</span>
            </div>
          `;
        } else if (enqueued.length > 0 && dequeued !== null) {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag ds-tag-pop">◄ Pop: Node ${escapeHtml(String(dequeued))}</span>
              <span class="ds-queue-action-tag ds-tag-push">+ Enq: [${enqueued.map(e => escapeHtml(String(e))).join(', ')}]</span>
            </div>
          `;
        } else if (enqueued.length > 0) {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag ds-tag-push">+ Enq: [${enqueued.map(e => escapeHtml(String(e))).join(', ')}]</span>
            </div>
          `;
        } else if (dequeued !== null) {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag ds-tag-pop">◄ Dequeued: Node ${escapeHtml(String(dequeued))}</span>
            </div>
          `;
        } else if (isBacktracking) {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag ds-tag-bt">◄ Backtrack Return Flow</span>
            </div>
          `;
        } else {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag ds-tag-idle">Ready to Start</span>
            </div>
          `;
        }

        let cellsHtml = '';
        if (queue.length === 0) {
          cellsHtml = `
            <div class="ds-queue-empty-box">
              <span style="font-size: 1.1rem; opacity: 0.8;">${isComplete ? (typeof Icons !== 'undefined' ? Icons.get('checkCircle', 'ui-icon-xs icon-emerald') : '') : ''}</span>
              <span style="font-size: 0.74rem; font-weight: 700; color: ${isComplete ? 'var(--accent-green)' : 'var(--text-muted)'};">Queue is Empty</span>
              <span style="font-size: 0.68rem; color: var(--text-muted); opacity: 0.8;">${isComplete ? `(All ${nodeCount} nodes explored)` : (isBacktracking ? '(Returning upward)' : '(All nodes explored)')}</span>
            </div>
          `;
        } else {
          cellsHtml = `
            <div class="ds-queue-cells-list">
              ${queue.map((node, idx) => {
                const isFront = idx === 0;
                const isRear = idx === queue.length - 1;
                const isNew = enqueued.includes(String(node)) || enqueued.includes(Number(node));
                return `
                  <div class="ds-queue-v-cell ${isFront ? 'is-front' : ''} ${isRear ? 'is-rear' : ''} ${isNew ? 'is-new' : ''}">
                    <div class="ds-queue-v-node">Node ${escapeHtml(String(node))}</div>
                    <div class="ds-queue-v-role">
                      ${isFront ? '<span class="ds-role-badge ds-role-front">FRONT</span>' : ''}
                      ${isRear ? '<span class="ds-role-badge ds-role-rear">REAR</span>' : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `;
        }

        return `
          <div class="ds-queue-tracker-card" aria-label="BFS FIFO Queue Tracker">
            <div class="ds-queue-tracker-top">
              <div class="ds-queue-tracker-title">
                <span style="font-weight: 900; color: #0284c7; display: flex; align-items: center; gap: 4px;">
                  ${typeof Icons !== 'undefined' ? Icons.get('queue', 'ui-icon-xs icon-blue') : ''} Queue (FIFO)
                </span>
                <span class="ds-queue-count-pill">${queue.length} in queue</span>
              </div>
              ${actionHtml}
            </div>

            <div class="ds-queue-conveyor-wrap">
              <div class="ds-queue-endpoint ds-endpoint-front">
                <span>◄ FRONT (Exit: pop(0))</span>
              </div>
              ${cellsHtml}
              <div class="ds-queue-endpoint ds-endpoint-rear">
                <span>REAR (Entry: append) ◄</span>
              </div>
            </div>

            <div class="ds-queue-tracker-footer">
              <span>First-In, First-Out</span>
              <span style="color: var(--text-muted); font-size: 0.65rem;">pop(0) ➔ append(v)</span>
            </div>
          </div>
        `;
      }

      function renderDfsStackTracker(frame) {
        const stack = (frame && frame.stack) || [];
        const op = frame && frame.op;
        const targetNode = frame && frame.active;
        const isBacktracking = frame && frame.isBacktracking;
        const isComplete = frame && frame.isComplete;

        let actionHtml = '';
        if (isComplete) {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag" style="border-color:#16a34a; color:#16a34a; background:rgba(22,163,74,0.15); font-weight:800; display:inline-flex; align-items:center; gap:4px;">${typeof Icons !== 'undefined' ? Icons.get('checkCircle', 'ui-icon-xs icon-emerald') : ''} Traversal Complete</span>
            </div>
          `;
        } else if (isBacktracking) {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag ds-tag-bt">◄ Backtrack (Pop frame)</span>
            </div>
          `;
        } else if (op === 'push' && targetNode !== null && targetNode !== undefined) {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag ds-tag-push" style="border-color:#a855f7; color:#a855f7; background:rgba(168,85,247,0.12);">+ Push dfs(${escapeHtml(String(targetNode))})</span>
            </div>
          `;
        } else if (stack.length > 0) {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag ds-tag-idle">Depth Dive Active</span>
            </div>
          `;
        } else {
          actionHtml = `
            <div class="ds-queue-action-row">
              <span class="ds-queue-action-tag ds-tag-idle">Ready to Start</span>
            </div>
          `;
        }

        let itemsHtml = '';
        if (stack.length === 0) {
          itemsHtml = `
            <div class="ds-queue-empty-box">
              <span style="font-size: 1.1rem; opacity: 0.8;">${isComplete ? (typeof Icons !== 'undefined' ? Icons.get('checkCircle', 'ui-icon-xs icon-emerald') : '') : ''}</span>
              <span style="font-size: 0.74rem; font-weight: 700; color: ${isComplete ? 'var(--accent-green)' : 'var(--text-muted)'};">Stack is Empty</span>
              <span style="font-size: 0.68rem; color: var(--text-muted); opacity: 0.8;">${isComplete ? '(Call stack unwound &amp; complete)' : '(Call stack unwound)'}</span>
            </div>
          `;
        } else {
          const reversed = [...stack].reverse();
          itemsHtml = `
            <div class="ds-stack-v-list">
              ${reversed.map((node, rIdx) => {
                const isTop = rIdx === 0;
                const isBase = rIdx === reversed.length - 1;
                return `
                  <div class="ds-stack-v-item ${isTop ? 'is-top' : ''}">
                    <div class="ds-stack-v-name">dfs(${escapeHtml(String(node))})</div>
                    <div class="ds-stack-v-badge">
                      ${isTop ? '<span class="ds-role-badge ds-role-tos">TOS</span>' : (isBase ? '<span class="ds-role-badge ds-role-base">BASE</span>' : '')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `;
        }

        return `
          <div class="ds-queue-tracker-card ds-stack-tracker-card" aria-label="DFS Call Stack Tracker">
            <div class="ds-queue-tracker-top">
              <div class="ds-queue-tracker-title">
                <span style="font-weight: 900; color: #a855f7; display: flex; align-items: center; gap: 4px;">
                  ${typeof Icons !== 'undefined' ? Icons.get('stack', 'ui-icon-xs icon-purple') : ''} Call Stack (LIFO)
                </span>
                <span class="ds-queue-count-pill" style="border-color: rgba(168,85,247,0.3); color: #a855f7;">Depth: ${stack.length}</span>
              </div>
              ${actionHtml}
            </div>

            <div class="ds-stack-v-wrap">
              <div class="ds-stack-endpoint ds-endpoint-tos">
                <span>▲ TOP OF STACK (stack[-1])</span>
              </div>
              ${itemsHtml}
              <div class="ds-stack-endpoint ds-endpoint-base">
                <span>▼ BASE: stack[0] (Root)</span>
              </div>
            </div>

            <div class="ds-queue-tracker-footer">
              <span>Last-In, First-Out</span>
              <span style="color: var(--text-muted); font-size: 0.65rem;">append() ➔ pop()</span>
            </div>
          </div>
        `;
      }

      let graphSimInterval = null;
      let graphSimStep = 0;

      const BFS_SIM_FRAMES = [
        { step: 0, visited: [], active: null, queue: ['0'], enqueued: ['0'], dequeued: null, forward: [], backtrack: [], label: 'Ready to start. Root Node 0 is enqueued into FIFO Queue.' },
        { step: 1, visited: ['0'], active: '0', queue: ['1', '2', '3'], enqueued: ['1', '2', '3'], dequeued: '0', forward: [], backtrack: [], label: 'Layer 0: Dequeued Root 0 from FRONT ➔ Enqueued Layer 1 neighbors [1, 2, 3] at REAR.' },
        { step: 2, visited: ['0', '1'], active: '1', queue: ['2', '3', '4', '5'], enqueued: ['4', '5'], dequeued: '1', forward: ['bfs-0-1'], backtrack: [], label: 'Layer 1: Dequeued Node 1 from FRONT ➔ Enqueued Layer 2 neighbors [4, 5] at REAR.' },
        { step: 3, visited: ['0', '1', '2'], active: '2', queue: ['3', '4', '5', '6'], enqueued: ['6'], dequeued: '2', forward: ['bfs-1-2', 'bfs-0-2'], backtrack: [], label: 'Layer 1 Scan: Dequeued Node 2 from FRONT ➔ Enqueued neighbor [6] at REAR.' },
        { step: 4, visited: ['0', '1', '2', '3'], active: '3', queue: ['4', '5', '6', '7'], enqueued: ['7'], dequeued: '3', forward: ['bfs-2-3', 'bfs-0-3'], backtrack: [], label: 'Layer 1 Scan: Dequeued Node 3 from FRONT ➔ Enqueued neighbor [7] at REAR.' },
        { step: 5, visited: ['0', '1', '2', '3', '4'], active: '4', queue: ['5', '6', '7'], enqueued: [], dequeued: '4', forward: ['bfs-3-4', 'bfs-1-4'], backtrack: [], label: 'Transition to Layer 2: Dequeued Node 4 (Leaf node; 0 unvisited neighbors).' },
        { step: 6, visited: ['0', '1', '2', '3', '4', '5'], active: '5', queue: ['6', '7'], enqueued: [], dequeued: '5', forward: ['bfs-4-5', 'bfs-1-5'], backtrack: [], label: 'Layer 2 Scan: Dequeued Node 5 (Leaf node; 0 unvisited neighbors).' },
        { step: 7, visited: ['0', '1', '2', '3', '4', '5', '6'], active: '6', queue: ['7'], enqueued: [], dequeued: '6', forward: ['bfs-5-6', 'bfs-2-6'], backtrack: [], label: 'Layer 2 Scan: Dequeued Node 6 (Leaf node; 0 unvisited neighbors).' },
        { step: 8, visited: ['0', '1', '2', '3', '4', '5', '6', '7'], active: '7', queue: [], enqueued: [], dequeued: '7', forward: ['bfs-6-7', 'bfs-3-7'], backtrack: [], label: 'Layer 2 Scan: Dequeued Node 7. All 8 nodes discovered! Queue empty.' },
        { step: 9, visited: ['0', '1', '2', '3', '4', '5', '6', '7'], active: '1', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-4-1'], isBacktracking: true, label: 'Backtrack: Node 4 traversal done ➔ Backtrack to Parent Node 1.' },
        { step: 10, visited: ['0', '1', '2', '3', '4', '5', '6', '7'], active: '1', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-5-1'], isBacktracking: true, label: 'Backtrack: Node 5 traversal done ➔ Backtrack to Parent Node 1.' },
        { step: 11, visited: ['0', '1', '2', '3', '4', '5', '6', '7'], active: '0', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-1-0'], isBacktracking: true, label: 'Backtrack: Node 1 subtree fully explored ➔ Backtrack to Root 0.' },
        { step: 12, visited: ['0', '1', '2', '3', '4', '5', '6', '7'], active: '2', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-6-2'], isBacktracking: true, label: 'Backtrack: Node 6 traversal done ➔ Backtrack to Parent Node 2.' },
        { step: 13, visited: ['0', '1', '2', '3', '4', '5', '6', '7'], active: '0', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-2-0'], isBacktracking: true, label: 'Backtrack: Node 2 subtree fully explored ➔ Backtrack to Root 0.' },
        { step: 14, visited: ['0', '1', '2', '3', '4', '5', '6', '7'], active: '3', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-7-3'], isBacktracking: true, label: 'Backtrack: Node 7 traversal done ➔ Backtrack to Parent Node 3.' },
        { step: 15, visited: ['0', '1', '2', '3', '4', '5', '6', '7'], active: '0', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-3-0'], isBacktracking: true, label: 'BFS Complete! Backtracked to Root 0. All levels and paths fully explored.' }
      ];

      const DFS_SIM_FRAMES = [
        { step: 0, visited: [], active: null, stack: ['0'], op: 'push', forward: [], backtrack: [], label: 'Ready to start. Root Node 0 is pushed to stack.' },
        { step: 1, visited: ['0'], active: '0', stack: ['0'], op: 'visit', forward: [], backtrack: [], label: 'Depth Dive: Visited Source Root 0.' },
        { step: 2, visited: ['0', '1'], active: '1', stack: ['0', '1'], op: 'push', forward: ['dfs-0-1'], backtrack: [], label: 'Depth Dive: Call dfs(1) pushed to Call Stack.' },
        { step: 3, visited: ['0', '1', '4'], active: '4', stack: ['0', '1', '4'], op: 'push', forward: ['dfs-1-4'], backtrack: [], label: 'Depth Dive: Call dfs(4) pushed (Leaf reached).' },
        { step: 4, visited: ['0', '1', '4'], active: '1', stack: ['0', '1'], op: 'pop', forward: [], backtrack: ['dfs-back-4-1'], isBacktracking: true, label: 'Backtrack: dfs(4) returns, popped from stack ➔ Return to Node 1.' },
        { step: 5, visited: ['0', '1', '4', '5'], active: '5', stack: ['0', '1', '5'], op: 'push', forward: ['dfs-1-5'], backtrack: [], label: 'Depth Dive: Call dfs(5) pushed (Leaf reached).' },
        { step: 6, visited: ['0', '1', '4', '5'], active: '1', stack: ['0', '1'], op: 'pop', forward: [], backtrack: ['dfs-back-5-1'], isBacktracking: true, label: 'Backtrack: dfs(5) returns, popped from stack ➔ Return to Node 1.' },
        { step: 7, visited: ['0', '1', '4', '5'], active: '0', stack: ['0'], op: 'pop', forward: [], backtrack: ['dfs-back-1-0'], isBacktracking: true, label: 'Backtrack: dfs(1) returns, popped from stack ➔ Return to Root 0.' },
        { step: 8, visited: ['0', '1', '4', '5', '2'], active: '2', stack: ['0', '2'], op: 'push', forward: ['dfs-0-2'], backtrack: [], label: 'Depth Dive: Call dfs(2) pushed to Call Stack.' },
        { step: 9, visited: ['0', '1', '4', '5', '2', '6'], active: '6', stack: ['0', '2', '6'], op: 'push', forward: ['dfs-2-6'], backtrack: [], label: 'Depth Dive: Call dfs(6) pushed (Leaf reached).' },
        { step: 10, visited: ['0', '1', '4', '5', '2', '6'], active: '2', stack: ['0', '2'], op: 'pop', forward: [], backtrack: ['dfs-back-6-2'], isBacktracking: true, label: 'Backtrack: dfs(6) returns, popped from stack ➔ Return to Node 2.' },
        { step: 11, visited: ['0', '1', '4', '5', '2', '6'], active: '0', stack: ['0'], op: 'pop', forward: [], backtrack: ['dfs-back-2-0'], isBacktracking: true, label: 'Backtrack: dfs(2) returns, popped from stack ➔ Return to Root 0.' },
        { step: 12, visited: ['0', '1', '4', '5', '2', '6', '3'], active: '3', stack: ['0', '3'], op: 'push', forward: ['dfs-0-3'], backtrack: [], label: 'Depth Dive: Call dfs(3) pushed to Call Stack.' },
        { step: 13, visited: ['0', '1', '4', '5', '2', '6', '3', '7'], active: '7', stack: ['0', '3', '7'], op: 'push', forward: ['dfs-3-7'], backtrack: [], label: 'Depth Dive: Call dfs(7) pushed (Leaf reached).' },
        { step: 14, visited: ['0', '1', '4', '5', '2', '6', '3', '7'], active: '3', stack: ['0', '3'], op: 'pop', forward: [], backtrack: ['dfs-back-7-3'], isBacktracking: true, label: 'Backtrack: dfs(7) returns, popped from stack ➔ Return to Node 3.' },
        { step: 15, visited: ['0', '1', '4', '5', '2', '6', '3', '7'], active: '0', stack: [], op: 'pop', forward: [], backtrack: ['dfs-back-3-0'], isBacktracking: true, label: 'DFS Complete! Backtracked to Root 0. All paths fully traversed.' }
      ];

      const BFS_SIM_FRAMES_6 = [
        { step: 0, visited: [], active: null, queue: ['A'], enqueued: ['A'], dequeued: null, forward: [], backtrack: [], label: 'Ready to start. Root Node A is enqueued into FIFO Queue.' },
        { step: 1, visited: ['A'], active: 'A', queue: ['B', 'C'], enqueued: ['B', 'C'], dequeued: 'A', forward: [], backtrack: [], label: 'Layer 0: Dequeued Root A from FRONT ➔ Enqueued Layer 1 neighbors [B, C] at REAR.' },
        { step: 2, visited: ['A', 'B'], active: 'B', queue: ['C', 'D', 'E'], enqueued: ['D', 'E'], dequeued: 'B', forward: ['bfs-A-B'], backtrack: [], label: 'Layer 1: Dequeued Node B from FRONT ➔ Enqueued Layer 2 neighbors [D, E] at REAR.' },
        { step: 3, visited: ['A', 'B', 'C'], active: 'C', queue: ['D', 'E', 'F'], enqueued: ['F'], dequeued: 'C', forward: ['bfs-A-C'], backtrack: [], label: 'Layer 1 Scan: Dequeued Node C from FRONT ➔ Enqueued neighbor [F] at REAR.' },
        { step: 4, visited: ['A', 'B', 'C', 'D'], active: 'D', queue: ['E', 'F'], enqueued: [], dequeued: 'D', forward: ['bfs-B-D'], backtrack: [], label: 'Transition to Layer 2: Dequeued Node D (Leaf node; 0 unvisited neighbors).' },
        { step: 5, visited: ['A', 'B', 'C', 'D', 'E'], active: 'E', queue: ['F'], enqueued: [], dequeued: 'E', forward: ['bfs-B-E'], backtrack: [], label: 'Layer 2 Scan: Dequeued Node E (Leaf node; 0 unvisited neighbors).' },
        { step: 6, visited: ['A', 'B', 'C', 'D', 'E', 'F'], active: 'F', queue: [], enqueued: [], dequeued: 'F', forward: ['bfs-C-F'], backtrack: [], label: 'Layer 2 Scan: Dequeued Node F. All 6 nodes discovered! Queue empty.' },
        { step: 7, visited: ['A', 'B', 'C', 'D', 'E', 'F'], active: 'B', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-D-B'], isBacktracking: true, label: 'Backtrack: Node D traversal done ➔ Backtrack to Parent Node B.' },
        { step: 8, visited: ['A', 'B', 'C', 'D', 'E', 'F'], active: 'B', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-E-B'], isBacktracking: true, label: 'Backtrack: Node E traversal done ➔ Backtrack to Parent Node B.' },
        { step: 9, visited: ['A', 'B', 'C', 'D', 'E', 'F'], active: 'A', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-B-A'], isBacktracking: true, label: 'Backtrack: Node B subtree fully explored ➔ Backtrack to Root A.' },
        { step: 10, visited: ['A', 'B', 'C', 'D', 'E', 'F'], active: 'C', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-F-C'], isBacktracking: true, label: 'Backtrack: Node F traversal done ➔ Backtrack to Parent Node C.' },
        { step: 11, visited: ['A', 'B', 'C', 'D', 'E', 'F'], active: 'A', queue: [], enqueued: [], dequeued: null, forward: [], backtrack: ['bfs-back-C-A'], isBacktracking: true, label: 'BFS Complete! Backtracked to Root A. All levels and paths fully explored.' }
      ];

      const DFS_SIM_FRAMES_6 = [
        { step: 0, visited: [], active: null, stack: ['A'], op: 'push', forward: [], backtrack: [], label: 'Ready to start. Root Node A is pushed to stack.' },
        { step: 1, visited: ['A'], active: 'A', stack: ['A'], op: 'visit', forward: [], backtrack: [], label: 'Depth Dive: Visited Source Root A.' },
        { step: 2, visited: ['A', 'B'], active: 'B', stack: ['A', 'B'], op: 'push', forward: ['dfs-A-B'], backtrack: [], label: 'Depth Dive: Call dfs(B) pushed to Call Stack.' },
        { step: 3, visited: ['A', 'B', 'D'], active: 'D', stack: ['A', 'B', 'D'], op: 'push', forward: ['dfs-B-D'], backtrack: [], label: 'Depth Dive: Call dfs(D) pushed (Leaf reached).' },
        { step: 4, visited: ['A', 'B', 'D'], active: 'B', stack: ['A', 'B'], op: 'pop', forward: [], backtrack: ['dfs-back-D-B'], isBacktracking: true, label: 'Backtrack: dfs(D) returns, popped from stack ➔ Return to Node B.' },
        { step: 5, visited: ['A', 'B', 'D', 'E'], active: 'E', stack: ['A', 'B', 'E'], op: 'push', forward: ['dfs-B-E'], backtrack: [], label: 'Depth Dive: Call dfs(E) pushed (Leaf reached).' },
        { step: 6, visited: ['A', 'B', 'D', 'E'], active: 'B', stack: ['A', 'B'], op: 'pop', forward: [], backtrack: ['dfs-back-E-B'], isBacktracking: true, label: 'Backtrack: dfs(E) returns, popped from stack ➔ Return to Node B.' },
        { step: 7, visited: ['A', 'B', 'D', 'E'], active: 'A', stack: ['A'], op: 'pop', forward: [], backtrack: ['dfs-back-B-A'], isBacktracking: true, label: 'Backtrack: dfs(B) returns, popped from stack ➔ Return to Root A.' },
        { step: 8, visited: ['A', 'B', 'D', 'E', 'C'], active: 'C', stack: ['A', 'C'], op: 'push', forward: ['dfs-A-C'], backtrack: [], label: 'Depth Dive: Call dfs(C) pushed to Call Stack.' },
        { step: 9, visited: ['A', 'B', 'D', 'E', 'C', 'F'], active: 'F', stack: ['A', 'C', 'F'], op: 'push', forward: ['dfs-C-F'], backtrack: [], label: 'Depth Dive: Call dfs(F) pushed (Leaf reached).' },
        { step: 10, visited: ['A', 'B', 'D', 'E', 'C', 'F'], active: 'C', stack: ['A', 'C'], op: 'pop', forward: [], backtrack: ['dfs-back-F-C'], isBacktracking: true, label: 'Backtrack: dfs(F) returns, popped from stack ➔ Return to Node C.' },
        { step: 11, visited: ['A', 'B', 'D', 'E', 'C', 'F'], active: 'A', stack: [], op: 'pop', forward: [], backtrack: ['dfs-back-C-A'], isBacktracking: true, label: 'DFS Complete! Backtracked to Root A. All paths fully traversed.' }
      ];

      function getActiveSimFrames() {
        const codeText = (getCodeInput() && getCodeInput().value) ? getCodeInput().value : '';
        const useLetters = codeText.includes("'A'") || codeText.includes('"A"') || codeText.includes("add_edge('A'");
        return {
          bfs: useLetters ? BFS_SIM_FRAMES_6 : BFS_SIM_FRAMES,
          dfs: useLetters ? DFS_SIM_FRAMES_6 : DFS_SIM_FRAMES,
          useLetters: useLetters
        };
      }

      window.__toggleGraphSim = function() {
        const btn = document.getElementById('btn-play-graph-sim');
        const simData = getActiveSimFrames();
        const maxLen = simData.bfs.length;

        if (graphSimInterval) {
          clearInterval(graphSimInterval);
          graphSimInterval = null;
          if (btn) btn.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('play', 'ui-icon-xs') : ''} Resume Animation`;
          return;
        }

        if (graphSimStep >= maxLen - 1) {
          graphSimStep = 0;
          updateGraphSimView(0);
        }

        if (btn) btn.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('pause', 'ui-icon-xs') : ''} Pause Animation`;

        graphSimInterval = setInterval(() => {
          const simDataInner = getActiveSimFrames();
          if (graphSimStep >= simDataInner.bfs.length - 1) {
            clearInterval(graphSimInterval);
            graphSimInterval = null;
            if (btn) btn.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('rotateCcw', 'ui-icon-xs') : ''} Replay Animation`;
            return;
          }

          graphSimStep++;
          updateGraphSimView(graphSimStep);
        }, 900);
      };

      window.__stepGraphSim = function(delta) {
        if (graphSimInterval) {
          clearInterval(graphSimInterval);
          graphSimInterval = null;
          const btn = document.getElementById('btn-play-graph-sim');
          if (btn) btn.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('play', 'ui-icon-xs') : ''} Resume Animation`;
        }
        const simData = getActiveSimFrames();
        let nextStep = graphSimStep + delta;
        if (nextStep < 0) nextStep = 0;
        if (nextStep >= simData.bfs.length) nextStep = simData.bfs.length - 1;
        graphSimStep = nextStep;
        updateGraphSimView(graphSimStep);
      };

      window.__resetGraphSim = function() {
        if (graphSimInterval) {
          clearInterval(graphSimInterval);
          graphSimInterval = null;
        }
        graphSimStep = 0;
        const btn = document.getElementById('btn-play-graph-sim');
        const statusEl = document.getElementById('graph-sim-status');
        if (btn) btn.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('play', 'ui-icon-xs') : ''} Play Animation`;
        if (statusEl) statusEl.innerHTML = 'Reset to start. Click Play or Next to watch animated traversal with active backtracking!';
        updateGraphSimView(0);
      };

      function updateGraphSimView(step) {
        const bfsTreeWrap = document.getElementById('bfs-tree-mount');
        const dfsTreeWrap = document.getElementById('dfs-tree-mount');
        const bfsQueueWrap = document.getElementById('bfs-queue-mount');
        const dfsStackWrap = document.getElementById('dfs-stack-mount');
        const bfsBanner = document.getElementById('bfs-output-banner-val');
        const dfsBanner = document.getElementById('dfs-output-banner-val');
        const statusEl = document.getElementById('graph-sim-status');

        if (!bfsTreeWrap || !dfsTreeWrap) return;

        const simData = getActiveSimFrames();
        const bfsFrame = simData.bfs[step] || simData.bfs[0];
        const dfsFrame = simData.dfs[step] || simData.dfs[0];

        bfsTreeWrap.innerHTML = generateTreeSvg('bfs', bfsFrame.visited, bfsFrame.active, bfsFrame.queue || [], false, { forward: bfsFrame.forward, backtrack: bfsFrame.backtrack }, simData.useLetters ? ['A','B','C','D','E','F'] : null);
        dfsTreeWrap.innerHTML = generateTreeSvg('dfs', dfsFrame.visited, dfsFrame.active, dfsFrame.stack || [], false, { forward: dfsFrame.forward, backtrack: dfsFrame.backtrack }, simData.useLetters ? ['A','B','C','D','E','F'] : null);

        if (bfsQueueWrap) bfsQueueWrap.innerHTML = renderBfsQueueTracker(bfsFrame);
        if (dfsStackWrap) dfsStackWrap.innerHTML = renderDfsStackTracker(dfsFrame);

        const sep = simData.useLetters ? ' -> ' : ', ';
        if (bfsBanner) {
          bfsBanner.textContent = bfsFrame.visited.length > 0 ? bfsFrame.visited.join(sep) : '(Starting traversal...)';
        }
        if (dfsBanner) {
          dfsBanner.textContent = dfsFrame.visited.length > 0 ? dfsFrame.visited.join(', ') : '(Starting traversal...)';
        }

        if (statusEl) {
          const isBt = bfsFrame.isBacktracking || dfsFrame.isBacktracking;
          const btBadge = isBt 
            ? `<span style="background:rgba(245, 158, 11, 0.22); border:1px solid #f59e0b; color:#f59e0b; padding:2px 8px; border-radius:4px; font-weight:800; font-size:0.75rem; margin-right:6px;">↩️ BACKTRACKING ACTIVE</span>`
            : '';
          statusEl.innerHTML = `${btBadge}<strong>Step ${step}/${simData.bfs.length - 1}:</strong> BFS: ${escapeHtml(bfsFrame.label)} &nbsp;|&nbsp; DFS: ${escapeHtml(dfsFrame.label)}`;
        }
      }

      function generateTreeSvg(mode, visitedList, activeNode, queueList, isLive = false, highlightEdges = { forward: [], backtrack: [] }, nodeKeys = null, isComplete = false) {
        const isFwd = (k) => highlightEdges && highlightEdges.forward && highlightEdges.forward.includes(k);
        const isBack = (k) => highlightEdges && highlightEdges.backtrack && highlightEdges.backtrack.includes(k);

        const codeText = (typeof getCodeInput === 'function' && getCodeInput() && getCodeInput().value) ? getCodeInput().value : '';
        const useLetters = (nodeKeys && (nodeKeys.includes('A') || nodeKeys.includes('B'))) ||
                           (visitedList && visitedList.some(k => ['A', 'B', 'C', 'D', 'E', 'F'].includes(k))) ||
                           (activeNode && ['A', 'B', 'C', 'D', 'E', 'F'].includes(activeNode)) ||
                           (queueList && queueList.some(k => ['A', 'B', 'C', 'D', 'E', 'F'].includes(k))) ||
                           (codeText.includes("'A'") || codeText.includes('"A"'));

        const TREE_COORDS = useLetters ? {
          'A': { x: 230, y: 55 },
          'B': { x: 140, y: 145 },
          'C': { x: 320, y: 145 },
          'D': { x: 80,  y: 235 },
          'E': { x: 200, y: 235 },
          'F': { x: 320, y: 235 }
        } : {
          '0': { x: 220, y: 55 },
          '1': { x: 110, y: 145 },
          '2': { x: 220, y: 145 },
          '3': { x: 330, y: 145 },
          '4': { x: 60,  y: 235 },
          '5': { x: 160, y: 235 },
          '6': { x: 260, y: 235 },
          '7': { x: 360, y: 235 }
        };

        const TREE_EDGES = useLetters ? [
          ['A', 'B'], ['A', 'C'],
          ['B', 'D'], ['B', 'E'],
          ['C', 'F']
        ] : [
          ['0', '1'], ['0', '2'], ['0', '3'],
          ['1', '4'], ['1', '5'],
          ['2', '6'],
          ['3', '7']
        ];

        // Edges
        let edgesSvg = '';
        TREE_EDGES.forEach(([u, v]) => {
          const p1 = TREE_COORDS[u];
          const p2 = TREE_COORDS[v];
          if (!p1 || !p2) return;
          const isTraversed = visitedList && visitedList.includes(u) && visitedList.includes(v);
          const strokeColor = isTraversed ? (mode === 'dfs' ? '#a855f7' : '#0284c7') : '#64748b';
          edgesSvg += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" class="ds-tree-edge-line" stroke="${strokeColor}" stroke-width="${isTraversed ? '3' : '2.2'}" />`;
        });

        // Traversal arrows with animations
        let arrowsSvg = '';
        if (mode === 'bfs') {
          arrowsSvg = useLetters ? `
            <!-- BFS: Forward Exploration from Root (A -> B, C) -->
            <line data-edge="bfs-A-B" x1="214" y1="71" x2="156" y2="129" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-A-B') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-A-B') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-A-C" x1="246" y1="71" x2="304" y2="129" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-A-C') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-A-C') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />

            <!-- BFS: Forward Exploration to Layer 2 (B->D, B->E, C->F) -->
            <line data-edge="bfs-B-D" x1="126" y1="166" x2="94" y2="214" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-B-D') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-B-D') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-B-E" x1="154" y1="166" x2="186" y2="214" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-B-E') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-B-E') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-C-F" x1="320" y1="166" x2="320" y2="214" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-C-F') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-C-F') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />

            <!-- BFS: Backtracking Traversal (Upward) -->
            <line data-edge="bfs-back-D-B" x1="88" y1="214" x2="132" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-D-B') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-D-B') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="bfs-back-E-B" x1="192" y1="214" x2="148" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-E-B') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-E-B') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="bfs-back-B-A" x1="148" y1="129" x2="222" y2="71" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-B-A') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-B-A') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="bfs-back-F-C" x1="326" y1="214" x2="326" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-F-C') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-F-C') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="bfs-back-C-A" x1="312" y1="129" x2="238" y2="71" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-C-A') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-C-A') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
          ` : `
            <!-- BFS: Forward Exploration from Root (0 -> 1, 2, 3) -->
            <line data-edge="bfs-0-1" x1="206" y1="72" x2="116" y2="128" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-0-1') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-0-1') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-0-2" x1="220" y1="78" x2="220" y2="122" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-0-2') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-0-2') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-0-3" x1="234" y1="72" x2="324" y2="128" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-0-3') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-0-3') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />

            <!-- BFS: Layer 1 Scan (1 -> 2 -> 3) -->
            <line data-edge="bfs-1-2" x1="135" y1="145" x2="195" y2="145" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-1-2') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-1-2') ? '3.8' : '2.4'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-2-3" x1="245" y1="145" x2="305" y2="145" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-2-3') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-2-3') ? '3.8' : '2.4'}" marker-end="url(#arrow-bfs)" />

            <!-- BFS: Layer 1 to Layer 2 Transition (3 -> 4 diagonal) -->
            <line data-edge="bfs-3-4" x1="315" y1="165" x2="80" y2="220" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-3-4') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-3-4') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />

            <!-- BFS: Forward Exploration to Layer 2 (1->4, 1->5, 2->6, 3->7) -->
            <line data-edge="bfs-1-4" x1="102" y1="164" x2="64" y2="216" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-1-4') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-1-4') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-1-5" x1="120" y1="166" x2="152" y2="215" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-1-5') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-1-5') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-2-6" x1="226" y1="166" x2="246" y2="215" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-2-6') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-2-6') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-3-7" x1="326" y1="166" x2="346" y2="215" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-3-7') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-3-7') ? '3.8' : '2.2'}" marker-end="url(#arrow-bfs)" />

            <!-- BFS: Layer 2 Scan (4 -> 5 -> 6 -> 7) -->
            <line data-edge="bfs-4-5" x1="85" y1="235" x2="135" y2="235" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-4-5') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-4-5') ? '3.8' : '2.4'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-5-6" x1="185" y1="235" x2="235" y2="235" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-5-6') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-5-6') ? '3.8' : '2.4'}" marker-end="url(#arrow-bfs)" />
            <line data-edge="bfs-6-7" x1="285" y1="235" x2="335" y2="235" class="ds-flow-arrow ds-bfs-arrow ${isFwd('bfs-6-7') ? 'active' : ''}" stroke="#0284c7" stroke-width="${isFwd('bfs-6-7') ? '3.8' : '2.4'}" marker-end="url(#arrow-bfs)" />

            <!-- BFS: BACKTRACKING TRAVERSAL (Layer 2 Return to Layer 1 Parents) -->
            <line data-edge="bfs-back-4-1" x1="74" y1="216" x2="112" y2="164" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-4-1') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-4-1') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="bfs-back-5-1" x1="162" y1="215" x2="130" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-5-1') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-5-1') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="bfs-back-6-2" x1="256" y1="215" x2="236" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-6-2') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-6-2') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="bfs-back-7-3" x1="356" y1="215" x2="336" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-7-3') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-7-3') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />

            <!-- BFS: BACKTRACKING TRAVERSAL (Layer 1 Return to Root 0) -->
            <line data-edge="bfs-back-1-0" x1="124" y1="128" x2="214" y2="72" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-1-0') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-1-0') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="bfs-back-2-0" x1="226" y1="122" x2="226" y2="78" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-2-0') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-2-0') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="bfs-back-3-0" x1="330" y1="128" x2="240" y2="72" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('bfs-back-3-0') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('bfs-back-3-0') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
          `;
        } else {
          arrowsSvg = useLetters ? `
            <!-- DFS Forward Dives (Down: A->B, B->D, B->E, A->C, C->F) -->
            <line data-edge="dfs-A-B" x1="214" y1="71" x2="156" y2="129" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-A-B') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-A-B') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />
            <line data-edge="dfs-B-D" x1="126" y1="166" x2="94" y2="214" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-B-D') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-B-D') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />
            <line data-edge="dfs-B-E" x1="154" y1="166" x2="186" y2="214" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-B-E') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-B-E') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />
            <line data-edge="dfs-A-C" x1="246" y1="71" x2="304" y2="129" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-A-C') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-A-C') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />
            <line data-edge="dfs-C-F" x1="320" y1="166" x2="320" y2="214" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-C-F') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-C-F') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />

            <!-- DFS Backtrack Traversal (Upward: D->B, E->B, B->A, F->C, C->A) -->
            <line data-edge="dfs-back-D-B" x1="88" y1="214" x2="132" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-D-B') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-D-B') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="dfs-back-E-B" x1="192" y1="214" x2="148" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-E-B') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-E-B') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="dfs-back-B-A" x1="148" y1="129" x2="222" y2="71" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-B-A') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-B-A') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="dfs-back-F-C" x1="326" y1="214" x2="326" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-F-C') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-F-C') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="dfs-back-C-A" x1="312" y1="129" x2="238" y2="71" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-C-A') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-C-A') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
          ` : `
            <!-- DFS Forward Dives (Down) -->
            <line data-edge="dfs-0-1" x1="206" y1="72" x2="116" y2="128" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-0-1') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-0-1') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />
            <line data-edge="dfs-1-4" x1="102" y1="164" x2="64" y2="216" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-1-4') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-1-4') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />
            <line data-edge="dfs-1-5" x1="120" y1="166" x2="152" y2="215" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-1-5') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-1-5') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />
            <line data-edge="dfs-0-2" x1="214" y1="78" x2="214" y2="122" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-0-2') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-0-2') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />
            <line data-edge="dfs-2-6" x1="226" y1="166" x2="246" y2="215" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-2-6') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-2-6') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />
            <line data-edge="dfs-0-3" x1="232" y1="72" x2="322" y2="128" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-0-3') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-0-3') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />
            <line data-edge="dfs-3-7" x1="326" y1="166" x2="346" y2="215" class="ds-flow-arrow ds-dfs-arrow ${isFwd('dfs-3-7') ? 'active' : ''}" stroke="#a855f7" stroke-width="${isFwd('dfs-3-7') ? '3.8' : '2.2'}" marker-end="url(#arrow-dfs)" />

            <!-- DFS Backtrack Traversal (Up) -->
            <line data-edge="dfs-back-4-1" x1="74" y1="216" x2="112" y2="164" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-4-1') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-4-1') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="dfs-back-5-1" x1="162" y1="215" x2="130" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-5-1') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-5-1') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="dfs-back-1-0" x1="124" y1="128" x2="214" y2="72" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-1-0') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-1-0') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="dfs-back-6-2" x1="256" y1="215" x2="236" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-6-2') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-6-2') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="dfs-back-2-0" x1="226" y1="122" x2="226" y2="78" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-2-0') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-2-0') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="dfs-back-7-3" x1="356" y1="215" x2="336" y2="166" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-7-3') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-7-3') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
            <line data-edge="dfs-back-3-0" x1="330" y1="128" x2="240" y2="72" class="ds-flow-arrow-back ds-backtrack-arrow ${isBack('dfs-back-3-0') ? 'active' : ''}" stroke="#f59e0b" stroke-width="${isBack('dfs-back-3-0') ? '4' : '2.4'}" marker-end="url(#arrow-backtrack)" />
          `;
        }

        // Nodes
        let nodesSvg = '';
        Object.keys(TREE_COORDS).forEach(key => {
          const pos = TREE_COORDS[key];
          const isVisited = visitedList && visitedList.includes(key);
          const isQueued = queueList && queueList.includes(key);
          const isActive = key === activeNode;

          let circleClasses = ['ds-tree-node-circle'];
          if (isVisited) circleClasses.push('visited');
          if (isActive && !isComplete) circleClasses.push('active');
          else if (isQueued && !isVisited) circleClasses.push('queued');

          nodesSvg += `
            <g class="ds-tree-node-group">
              ${isActive ? `<circle cx="${pos.x}" cy="${pos.y}" class="ds-radar-ring" fill="none" stroke="#f59e0b" />` : ''}
              <circle cx="${pos.x}" cy="${pos.y}" r="21" class="${circleClasses.join(' ')}" />
              <text x="${pos.x}" y="${pos.y}" class="ds-tree-node-text">${key}</text>
              ${isActive && !isComplete ? `<text x="${pos.x}" y="${pos.y - 26}" text-anchor="middle" font-size="10" font-weight="bold" fill="#f59e0b">ACTIVE</text>` : ''}
              ${isVisited && (!isActive || isComplete) ? `<text x="${pos.x + 13}" y="${pos.y - 12}" font-size="12" fill="#15803d" font-weight="900">✓</text>` : ''}
            </g>
          `;
        });

        // Layer boxes for BFS, or Source Node pointer for DFS
        let layerBoxesSvg = '';
        if (mode === 'bfs') {
          layerBoxesSvg = useLetters ? `
            <!-- Layer 0 Bounding Box -->
            <rect x="170" y="22" width="120" height="66" class="ds-tree-layer-rect" />
            <text x="100" y="58" class="ds-tree-layer-label">Layer 0</text>
            <text x="300" y="58" font-size="11" font-weight="bold" fill="#0284c7">Source Node</text>

            <!-- Layer 1 Bounding Box -->
            <rect x="80" y="112" width="300" height="66" class="ds-tree-layer-rect" />
            <text x="390" y="148" class="ds-tree-layer-label">Layer 1</text>

            <!-- Layer 2 Bounding Box -->
            <rect x="40" y="202" width="340" height="66" class="ds-tree-layer-rect" />
            <text x="390" y="238" class="ds-tree-layer-label">Layer 2</text>
          ` : `
            <!-- Layer 0 Bounding Box -->
            <rect x="160" y="22" width="120" height="66" class="ds-tree-layer-rect" />
            <text x="85" y="58" class="ds-tree-layer-label">Layer 0</text>
            <text x="295" y="58" font-size="11" font-weight="bold" fill="#0284c7">Source Node</text>

            <!-- Layer 1 Bounding Box -->
            <rect x="55" y="112" width="330" height="66" class="ds-tree-layer-rect" />
            <text x="395" y="148" class="ds-tree-layer-label">Layer 1</text>

            <!-- Layer 2 Bounding Box -->
            <rect x="15" y="202" width="375" height="66" class="ds-tree-layer-rect" />
            <text x="400" y="238" class="ds-tree-layer-label">Layer 2</text>
          `;
        } else {
          layerBoxesSvg = `
            <text x="${useLetters ? '300' : '295'}" y="58" font-size="11" font-weight="bold" fill="var(--text-main)">Source Node</text>
          `;
        }

        return `
          <svg class="ds-tree-svg" viewBox="0 0 460 300">
            <defs>
              <marker id="arrow-bfs" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#0284c7" class="ds-bfs-marker-path" />
              </marker>
              <marker id="arrow-bfs-back" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f59e0b" class="ds-backtrack-marker-path" />
              </marker>
              <marker id="arrow-dfs" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#a855f7" class="ds-dfs-marker-path" />
              </marker>
              <marker id="arrow-dfs-back" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f59e0b" class="ds-backtrack-marker-path" />
              </marker>
              <marker id="arrow-backtrack" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#f59e0b" class="ds-backtrack-marker-path" />
              </marker>
            </defs>

            ${layerBoxesSvg}
            ${edgesSvg}
            ${arrowsSvg}
            ${nodesSvg}
          </svg>
        `;
      }

      function generateGenericGraphSvg(nodeKeys, graphObj, visitedList, activeNode, queueList) {
        const positions = {};
        nodeKeys.forEach((k, idx) => {
          const angle = (idx / nodeKeys.length) * 2 * Math.PI - Math.PI / 2;
          positions[k] = {
            x: Math.round(230 + 150 * Math.cos(angle)),
            y: Math.round(145 + 95 * Math.sin(angle))
          };
        });

        let edgesSvg = '';
        nodeKeys.forEach(u => {
          const neighbors = graphObj[u] ? (graphObj[u].value || graphObj[u] || []) : [];
          neighbors.forEach(vObj => {
            let v = vObj;
            if (vObj && typeof vObj === 'object') {
              if (vObj.name !== undefined) v = vObj.name;
              else if (vObj.value !== undefined && typeof vObj.value !== 'object') v = vObj.value;
              else if (vObj.value && vObj.value.name) v = vObj.value.name.value !== undefined ? vObj.value.name.value : vObj.value.name;
              else if (vObj.display) v = vObj.display;
            }
            v = String(v);
            if (positions[u] && positions[v]) {
              const isTraversed = visitedList.includes(u) && visitedList.includes(v);
              edgesSvg += `<line x1="${positions[u].x}" y1="${positions[u].y}" x2="${positions[v].x}" y2="${positions[v].y}" stroke="${isTraversed ? '#0284c7' : '#334155'}" stroke-width="${isTraversed ? '3' : '2'}" />`;
            }
          });
        });

        let nodesSvg = '';
        nodeKeys.forEach(node => {
          const pos = positions[node];
          const isVisited = visitedList.includes(node);
          const isQueued = queueList && queueList.includes(node);
          const isActive = node === activeNode;

          let circleClasses = ['ds-tree-node-circle'];
          if (isActive) circleClasses.push('active');
          else if (isVisited) circleClasses.push('visited');
          else if (isQueued) circleClasses.push('queued');

          nodesSvg += `
            <g class="ds-tree-node-group">
              ${isActive ? `<circle cx="${pos.x}" cy="${pos.y}" class="ds-radar-ring" fill="none" stroke="#f59e0b" />` : ''}
              <circle cx="${pos.x}" cy="${pos.y}" r="21" class="${circleClasses.join(' ')}" />
              <text x="${pos.x}" y="${pos.y}" class="ds-tree-node-text">${escapeHtml(node)}</text>
              ${isActive ? `<text x="${pos.x}" y="${pos.y - 26}" text-anchor="middle" font-size="10" font-weight="bold" fill="#f59e0b">ACTIVE</text>` : ''}
              ${isVisited && !isActive ? `<text x="${pos.x + 13}" y="${pos.y - 12}" font-size="12" fill="#15803d" font-weight="900">✓</text>` : ''}
            </g>
          `;
        });

        return `
          <svg class="ds-tree-svg" viewBox="0 0 460 300">
            ${edgesSvg}
            ${nodesSvg}
          </svg>
        `;
      }

  function setDSMode(mode) {
    currentDSMode = mode;
  }
  function getDSMode() {
    return currentDSMode;
  }

  return {
    getInitialBubbleArray,
    computeAllBubblePasses,
    renderBubbleMatrixView,
    renderDataStructures,
    renderBubbleSortVisualizer,
    renderSelectionSortVisualizer,
    renderInsertionSortVisualizer,
    renderQuickSortVisualizer,
    renderMergeSortVisualizer,
    renderStandardArrayVisualizer,
    renderStackDS,
    renderQueueDS,
    renderGraphDS,
    setDSMode,
    getDSMode
  };
})();

if (typeof window !== 'undefined') {
  window.DataStructuresVisualizer = DataStructuresVisualizer;
  window.renderDataStructures = DataStructuresVisualizer.renderDataStructures;
  window.renderBubbleMatrixView = DataStructuresVisualizer.renderBubbleMatrixView;
  window.renderBubbleSortVisualizer = DataStructuresVisualizer.renderBubbleSortVisualizer;
  window.renderSelectionSortVisualizer = DataStructuresVisualizer.renderSelectionSortVisualizer;
  window.renderInsertionSortVisualizer = DataStructuresVisualizer.renderInsertionSortVisualizer;
  window.renderQuickSortVisualizer = DataStructuresVisualizer.renderQuickSortVisualizer;
  window.renderMergeSortVisualizer = DataStructuresVisualizer.renderMergeSortVisualizer;
  window.renderStandardArrayVisualizer = DataStructuresVisualizer.renderStandardArrayVisualizer;
  window.renderStackDS = DataStructuresVisualizer.renderStackDS;
  window.renderQueueDS = DataStructuresVisualizer.renderQueueDS;
  window.renderGraphDS = DataStructuresVisualizer.renderGraphDS;
  window.setDSMode = (mode) => DataStructuresVisualizer.setDSMode(mode);
}
if (typeof global !== 'undefined') {
  global.DataStructuresVisualizer = DataStructuresVisualizer;
  global.renderDataStructures = DataStructuresVisualizer.renderDataStructures;
  global.renderBubbleMatrixView = DataStructuresVisualizer.renderBubbleMatrixView;
  global.renderBubbleSortVisualizer = DataStructuresVisualizer.renderBubbleSortVisualizer;
  global.renderSelectionSortVisualizer = DataStructuresVisualizer.renderSelectionSortVisualizer;
  global.renderInsertionSortVisualizer = DataStructuresVisualizer.renderInsertionSortVisualizer;
  global.renderQuickSortVisualizer = DataStructuresVisualizer.renderQuickSortVisualizer;
  global.renderMergeSortVisualizer = DataStructuresVisualizer.renderMergeSortVisualizer;
  global.renderStandardArrayVisualizer = DataStructuresVisualizer.renderStandardArrayVisualizer;
  global.renderStackDS = DataStructuresVisualizer.renderStackDS;
  global.renderQueueDS = DataStructuresVisualizer.renderQueueDS;
  global.renderGraphDS = DataStructuresVisualizer.renderGraphDS;
  global.setDSMode = (mode) => DataStructuresVisualizer.setDSMode(mode);
}
