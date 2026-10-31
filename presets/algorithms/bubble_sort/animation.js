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
