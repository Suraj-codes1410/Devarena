/**
 * Animation plugin for Next Greater Element (Monotonic Stack)
 */
(function(root) {
  const plugin = {
    id: 'nextGreater',
    render(container, snap, vars, helpers) {
      if (typeof window !== 'undefined' && typeof window.renderStackDS === 'function') {
        const stackVars = Object.assign({}, vars);
        if (!stackVars.stack && stackVars.st) stackVars.stack = stackVars.st;
        window.renderStackDS(snap, stackVars, container, helpers ? helpers.statusSummary : null, helpers ? helpers.badge : null, helpers ? helpers.complexity : null);
        if (helpers && helpers.badge) helpers.badge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('stack', 'ui-icon-xs icon-amber') : ''} Monotonic Stack (NGE)`;
        return true;
      }
      return false;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plugin;
  root.DevArenaAnimations = root.DevArenaAnimations || {};
  root.DevArenaAnimations['nextGreater'] = plugin;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
