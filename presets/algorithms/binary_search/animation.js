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
