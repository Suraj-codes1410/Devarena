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
