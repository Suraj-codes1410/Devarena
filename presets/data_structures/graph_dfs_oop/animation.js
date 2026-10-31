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
