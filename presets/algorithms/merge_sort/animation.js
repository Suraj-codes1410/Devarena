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
