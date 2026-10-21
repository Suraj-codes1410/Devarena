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
        }

        // BUBBLE SORT VISUALIZER
        if (isBubbleSort) {
          renderBubbleSortVisualizer(snap, items, iVal, jVal, nVal, container);
          return;
        }

        // BINARY SEARCH & LINEAR SEARCH & GENERAL ARRAY VISUALIZER
        renderStandardArrayVisualizer(items, isBinarySearch, isLinearSearch, low, mid, high, target, found, found_idx, iVal, container);
      }

      function renderBubbleSortVisualizer(snap, items, iVal, jVal, nVal, container) {
        const viewTabs = `
          <div class="ds-bubble-view-tabs">
            <div style="font-size:0.84rem; font-weight:800; color:var(--text-main); display:flex; align-items:center; gap:8px;">
              <span>🫧 Bubble Sort Visualizer</span>
              <span style="font-size:0.72rem; color:var(--text-muted); font-weight:normal;">(Pass 1 Adjacent Comparison &amp; Swaps Matrix)</span>
            </div>
            <div class="ds-bubble-view-btn-group">
              <button class="ds-bubble-view-btn ${bubbleDSViewMode === 'matrix' ? 'active' : ''}" onclick="window.__setBubbleView('matrix')">📜 Full Passes Matrix</button>
              <button class="ds-bubble-view-btn ${bubbleDSViewMode === 'arena' ? 'active' : ''}" onclick="window.__setBubbleView('arena')">🎬 Live Swapping Arena</button>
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
                  <button class="btn" onclick="window.__triggerLiveSwap(${jVal}, ${jVal + 1})" style="background: var(--accent-amber); color: #000; font-weight: 800; padding: 6px 14px; font-size: 0.82rem; border-radius: 4px; cursor: pointer;">
                    🔀 Animate Card Swap
                  </button>
                ` : ''}
                <button class="btn" onclick="stepForward()" style="background: var(--accent-blue); color: #fff; font-weight: 800; padding: 6px 14px; font-size: 0.82rem; border-radius: 4px; cursor: pointer;">
                  ▶ Step Next Microstep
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