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
