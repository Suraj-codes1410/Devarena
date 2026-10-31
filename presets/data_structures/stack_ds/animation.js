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
