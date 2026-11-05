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
