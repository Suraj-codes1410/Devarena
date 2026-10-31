/**
 * Animation plugin for Queue (FIFO)
 */
(function(root) {
  const plugin = {
    id: 'queueDS',
    render(container, snap, vars, helpers) {
      if (typeof window !== 'undefined' && typeof window.renderQueueDS === 'function') {
        window.renderQueueDS(snap, vars, container, helpers ? helpers.statusSummary : null, helpers ? helpers.badge : null, helpers ? helpers.complexity : null);
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['queueDS'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
