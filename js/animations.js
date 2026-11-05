/**
 * DevArena Studio - Modular Animations Registry
 * Generated automatically by scripts/compile_presets.js from presets/
 */
(function(root) {
  const DevArenaAnimations = {};

  if (typeof window !== 'undefined') {
    window.DevArenaAnimations = DevArenaAnimations;
  }
  if (typeof global !== 'undefined') {
    global.DevArenaAnimations = DevArenaAnimations;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DevArenaAnimations;
  }
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));

/* --- Animation: binarySearch --- */
/**
 * Animation plugin for Binary Search
 */
(function(root) {
  const plugin = {
    id: 'binarySearch',
    render(container, snap, vars, helpers) {
      if (helpers && helpers.badge) helpers.badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('zap', 'ui-icon-xs icon-amber') : ''} Binary Search`;
      let listEntry = vars.arr || vars.nums || vars.data || Object.values(vars).find(v => v && v.type === 'list');
      const items = (listEntry && listEntry.value) ? listEntry.value : [];
      const low = vars.low !== undefined ? Number(vars.low.value) : null;
      const mid = vars.mid !== undefined ? Number(vars.mid.value) : null;
      const high = vars.high !== undefined ? Number(vars.high.value) : null;
      const target = vars.target !== undefined ? vars.target.value : null;
      const found = vars.found !== undefined ? Boolean(vars.found.value) : false;

      if (helpers && helpers.statusSummary) {
        helpers.statusSummary.innerHTML = `Search Window: <span style="color:var(--accent-green);">low=${low !== null ? low : '?'}</span> .. <span style="color:var(--accent-amber);">mid=${mid !== null ? mid : '?'}</span> .. <span style="color:var(--accent-rose);">high=${high !== null ? high : '?'}</span> | Target: <strong>${target !== null ? target : '?'}</strong>`;
      }
      if (helpers && helpers.complexity) {
        helpers.complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Divide &amp; Conquer:</strong> Binary Search divides search space in half each iteration. Time Complexity: <strong>O(log₂ n)</strong>. Best: <strong>O(1)</strong>. Space: <strong>O(1)</strong>. Strictly requires sorted input!`;
      }

      if (typeof window !== 'undefined' && typeof window.renderStandardArrayVisualizer === 'function') {
        window.renderStandardArrayVisualizer(items, true, false, low, mid, high, target, found, mid, null, container);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['binarySearch'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: bubbleSort --- */
/**
 * Animation plugin for Bubble Sort
 */
(function(root) {
  const plugin = {
    id: 'bubbleSort',
    render(container, snap, vars, helpers) {
      if (helpers && helpers.badge) helpers.badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('barChart', 'ui-icon-xs icon-cyan') : ''} Bubble Sort`;
      let listEntry = vars.arr || vars.nums || vars.data || Object.values(vars).find(v => v && v.type === 'list');
      const items = (listEntry && listEntry.value) ? listEntry.value : [];
      const iVal = vars.i !== undefined ? Number(vars.i.value) : null;
      const jVal = vars.j !== undefined ? Number(vars.j.value) : null;
      const nVal = vars.n !== undefined ? Number(vars.n.value) : items.length;

      if (helpers && helpers.statusSummary) {
        const valJ = (jVal !== null && items[jVal] !== undefined) ? items[jVal].display : '?';
        const valJ1 = (jVal !== null && items[jVal + 1] !== undefined) ? items[jVal + 1].display : '?';
        helpers.statusSummary.innerHTML = `Pass i=${iVal !== null ? iVal : 0} | Comparing <span style="color:var(--accent-rose); font-weight:bold;">arr[${jVal !== null ? jVal : '?'}] (${valJ})</span> vs <span style="color:var(--accent-amber); font-weight:bold;">arr[${jVal !== null ? jVal + 1 : '?'}] (${valJ1})</span>`;
      }
      if (helpers && helpers.complexity) {
        helpers.complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Bubble Sort:</strong> Repeatedly compares adjacent pairs and bubbles the largest item to the end. Total Passes = <strong>n - 1</strong>. Comparisons = <strong>n(n-1)/2</strong>. Time Complexity: <strong>O(n²)</strong>. Space: <strong>O(1)</strong>.`;
      }

      if (typeof window !== 'undefined' && typeof window.renderBubbleSortVisualizer === 'function') {
        window.renderBubbleSortVisualizer(snap, items, iVal, jVal, nVal, container);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['bubbleSort'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: insertionSort --- */
/**
 * Animation plugin for Insertion Sort
 */
(function(root) {
  const plugin = {
    id: 'insertionSort',
    render(container, snap, vars, helpers) {
      if (helpers && helpers.badge) helpers.badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('barChart', 'ui-icon-xs icon-blue') : ''} Insertion Sort`;
      let listEntry = vars.arr || vars.nums || vars.data || Object.values(vars).find(v => v && v.type === 'list');
      const items = (listEntry && listEntry.value) ? listEntry.value : [];
      const iVal = vars.i !== undefined ? Number(vars.i.value) : null;
      const jVal = vars.j !== undefined ? Number(vars.j.value) : null;
      const keyVal = vars.key !== undefined ? vars.key.value : (iVal !== null && items[iVal] ? items[iVal].display : '?');
      const nVal = vars.n !== undefined ? Number(vars.n.value) : items.length;

      if (helpers && helpers.statusSummary) {
        helpers.statusSummary.innerHTML = `Pass i=${iVal !== null ? iVal : 1} | Key to Insert: <span style="color:var(--accent-amber); font-weight:bold;">[ ${keyVal} ]</span> | Shifting j=<span style="color:var(--accent-rose); font-weight:bold;">${jVal !== null ? jVal : '?'}</span>`;
      }
      if (helpers && helpers.complexity) {
        helpers.complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Insertion Sort:</strong> Inserts each element from unsorted part into correct position in sorted prefix (playing cards model). Best Case: <strong>O(n)</strong> (already sorted). Worst Case: <strong>O(n²)</strong>. Space: <strong>O(1)</strong>.`;
      }

      if (typeof window !== 'undefined' && typeof window.renderInsertionSortVisualizer === 'function') {
        window.renderInsertionSortVisualizer(snap, items, iVal, jVal, keyVal, nVal, container);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['insertionSort'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: linearSearch --- */
/**
 * Animation plugin for Linear Search
 */
(function(root) {
  const plugin = {
    id: 'linearSearch',
    render(container, snap, vars, helpers) {
      if (helpers && helpers.badge) helpers.badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('search', 'ui-icon-xs icon-blue') : ''} Linear Search`;
      let listEntry = vars.arr || vars.nums || vars.data || Object.values(vars).find(v => v && v.type === 'list');
      const items = (listEntry && listEntry.value) ? listEntry.value : [];
      const iVal = vars.i !== undefined ? Number(vars.i.value) : null;
      const target = vars.target !== undefined ? vars.target.value : null;
      const found_idx = vars.found_idx !== undefined ? Number(vars.found_idx.value) : null;
      const found = found_idx !== null && found_idx !== -1;

      if (helpers && helpers.statusSummary) {
        const curVal = (items[iVal] !== undefined) ? items[iVal].display : '?';
        helpers.statusSummary.innerHTML = `Scanning index i=${iVal !== null ? iVal : '?'} | Inspecting <span style="color:var(--accent-blue);">arr[${iVal !== null ? iVal : '?'}] (${curVal})</span> against Target: <strong>${target !== null ? target : '?'}</strong>`;
      }
      if (helpers && helpers.complexity) {
        helpers.complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Sequential Scan:</strong> Linear search checks every element from index 0 to n-1. Best Case: <strong>O(1)</strong> (first item). Worst/Average Case: <strong>O(n)</strong>. Works on unsorted data.`;
      }

      if (typeof window !== 'undefined' && typeof window.renderStandardArrayVisualizer === 'function') {
        window.renderStandardArrayVisualizer(items, false, true, null, null, null, target, found, found_idx, iVal, container);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['linearSearch'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: mergeSort --- */
/**
 * Animation plugin for Merge Sort
 */
(function(root) {
  const plugin = {
    id: 'mergeSort',
    render(container, snap, vars, helpers) {
      if (helpers && helpers.badge) helpers.badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('workflow', 'ui-icon-xs icon-purple') : ''} Merge Sort`;
      let listEntry = vars.arr || vars.nums || vars.data || Object.values(vars).find(v => v && v.type === 'list');
      const items = (listEntry && listEntry.value) ? listEntry.value : [];

      if (helpers && helpers.statusSummary) {
        helpers.statusSummary.innerHTML = `Merging sorted left and right subarrays into unified target list`;
      }
      if (helpers && helpers.complexity) {
        helpers.complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Merge Sort:</strong> Stable divide-and-conquer algorithm. Recursively divides array into halves and merges sorted sublists. Time Complexity: <strong>O(n log n)</strong> in all cases. Auxiliary Space: <strong>O(n)</strong>.`;
      }

      if (typeof window !== 'undefined' && typeof window.renderMergeSortVisualizer === 'function') {
        window.renderMergeSortVisualizer(snap, items, vars, container);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['mergeSort'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: quickSort --- */
/**
 * Animation plugin for Quick Sort
 */
(function(root) {
  const plugin = {
    id: 'quickSort',
    render(container, snap, vars, helpers) {
      if (helpers && helpers.badge) helpers.badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('zap', 'ui-icon-xs icon-amber') : ''} Quick Sort`;
      let listEntry = vars.arr || vars.nums || vars.data || Object.values(vars).find(v => v && v.type === 'list');
      const items = (listEntry && listEntry.value) ? listEntry.value : [];
      const low = vars.low !== undefined ? Number(vars.low.value) : 0;
      const high = vars.high !== undefined ? Number(vars.high.value) : items.length - 1;
      const pivotVal = vars.pivot !== undefined ? vars.pivot.value : (high !== null && items[high] ? items[high].display : '?');

      if (helpers && helpers.statusSummary) {
        helpers.statusSummary.innerHTML = `Partitioning around Pivot: <span style="color:var(--accent-amber); font-weight:bold;">${pivotVal}</span> | low=${low}, high=${high}`;
      }
      if (helpers && helpers.complexity) {
        helpers.complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Quick Sort:</strong> Divide-and-conquer partition algorithm. Selects a pivot and partitions array into smaller and greater elements, then sorts subarrays recursively. Average Time: <strong>O(n log n)</strong>. Worst: <strong>O(n²)</strong>. Space: <strong>O(log n)</strong> stack.`;
      }

      if (typeof window !== 'undefined' && typeof window.renderQuickSortVisualizer === 'function') {
        window.renderQuickSortVisualizer(snap, items, vars, container);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['quickSort'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: selectionSort --- */
/**
 * Animation plugin for Selection Sort
 */
(function(root) {
  const plugin = {
    id: 'selectionSort',
    render(container, snap, vars, helpers) {
      if (helpers && helpers.badge) helpers.badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('target', 'ui-icon-xs icon-amber') : ''} Selection Sort`;
      let listEntry = vars.arr || vars.nums || vars.data || Object.values(vars).find(v => v && v.type === 'list');
      const items = (listEntry && listEntry.value) ? listEntry.value : [];
      const iVal = vars.i !== undefined ? Number(vars.i.value) : null;
      const jVal = vars.j !== undefined ? Number(vars.j.value) : null;
      const minIdx = vars.min_idx !== undefined ? Number(vars.min_idx.value) : iVal;
      const nVal = vars.n !== undefined ? Number(vars.n.value) : items.length;

      if (helpers && helpers.statusSummary) {
        helpers.statusSummary.innerHTML = `Pass i=${iVal !== null ? iVal : 0} | Min index min_idx=<span style="color:var(--accent-amber); font-weight:bold;">${minIdx !== null ? minIdx : '?'}</span> | Scanning j=<span style="color:var(--accent-cyan); font-weight:bold;">${jVal !== null ? jVal : '?'}</span>`;
      }
      if (helpers && helpers.complexity) {
        helpers.complexity.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''}</span> <strong>CBSE Selection Sort:</strong> Scans unsorted sublist to find the minimum element and performs a single swap per pass. Total Passes = <strong>n - 1</strong>. Comparisons = <strong>n(n-1)/2</strong>. Swaps = <strong>O(n)</strong>. Time Complexity: <strong>O(n²)</strong>. Space: <strong>O(1)</strong>.`;
      }

      if (typeof window !== 'undefined' && typeof window.renderSelectionSortVisualizer === 'function') {
        window.renderSelectionSortVisualizer(snap, items, iVal, jVal, minIdx, nVal, container);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['selectionSort'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: graphBFS --- */
/**
 * Animation plugin for Graph BFS (Adjacency List)
 */
(function(root) {
  const plugin = {
    id: 'graphBFS',
    render(container, snap, vars, helpers) {
      if (typeof window !== 'undefined' && typeof window.renderGraphDS === 'function') {
        window.renderGraphDS(snap, vars, container, helpers ? helpers.statusSummary : null, helpers ? helpers.badge : null, helpers ? helpers.complexity : null);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['graphBFS'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: graphBFSNodes --- */
/**
 * Animation plugin for Graph BFS (Nodes & OOP)
 */
(function(root) {
  const plugin = {
    id: 'graphBFSNodes',
    render(container, snap, vars, helpers) {
      if (typeof window !== 'undefined' && typeof window.renderGraphDS === 'function') {
        window.renderGraphDS(snap, vars, container, helpers ? helpers.statusSummary : null, helpers ? helpers.badge : null, helpers ? helpers.complexity : null);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['graphBFSNodes'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: graphDFS --- */
/**
 * Animation plugin for Graph DFS (Adjacency List)
 */
(function(root) {
  const plugin = {
    id: 'graphDFS',
    render(container, snap, vars, helpers) {
      if (typeof window !== 'undefined' && typeof window.renderGraphDS === 'function') {
        window.renderGraphDS(snap, vars, container, helpers ? helpers.statusSummary : null, helpers ? helpers.badge : null, helpers ? helpers.complexity : null);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['graphDFS'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: graphDFSOOP --- */
/**
 * Animation plugin for Graph DFS (defaultdict & Stack)
 */
(function(root) {
  const plugin = {
    id: 'graphDFSOOP',
    render(container, snap, vars, helpers) {
      if (typeof window !== 'undefined' && typeof window.renderGraphDS === 'function') {
        window.renderGraphDS(snap, vars, container, helpers ? helpers.statusSummary : null, helpers ? helpers.badge : null, helpers ? helpers.complexity : null);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['graphDFSOOP'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: nextGreater --- */
/**
 * Animation plugin for Next Greater Element (Monotonic Stack)
 */
(function(root) {
  const plugin = {
    id: 'nextGreater',
    render(container, snap, vars, helpers) {
      if (typeof window !== 'undefined' && typeof window.renderStackDS === 'function') {
        const stackVars = Object.assign({}, vars);
        if (!stackVars.stack && stackVars.st) stackVars.stack = stackVars.st;
        window.renderStackDS(snap, stackVars, container, helpers ? helpers.statusSummary : null, helpers ? helpers.badge : null, helpers ? helpers.complexity : null);
        if (helpers && helpers.badge) helpers.badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('stack', 'ui-icon-xs icon-amber') : ''} Monotonic Stack (NGE)`;
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['nextGreater'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: queueDS --- */
/**
 * Animation plugin for Queue (FIFO)
 */
(function(root) {
  const plugin = {
    id: 'queueDS',
    render(container, snap, vars, helpers) {
      if (typeof window !== 'undefined' && typeof window.renderQueueDS === 'function') {
        window.renderQueueDS(snap, vars, container, helpers ? helpers.statusSummary : null, helpers ? helpers.badge : null, helpers ? helpers.complexity : null);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['queueDS'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));


/* --- Animation: stackDS --- */
/**
 * Animation plugin for Stack (LIFO)
 */
(function(root) {
  const plugin = {
    id: 'stackDS',
    render(container, snap, vars, helpers) {
      if (typeof window !== 'undefined' && typeof window.renderStackDS === 'function') {
        window.renderStackDS(snap, vars, container, helpers ? helpers.statusSummary : null, helpers ? helpers.badge : null, helpers ? helpers.complexity : null);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['stackDS'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));

