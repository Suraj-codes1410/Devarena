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
