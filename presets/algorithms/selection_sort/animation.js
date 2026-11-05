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
