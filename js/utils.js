/* ==========================================================================
   UTILITY HELPERS (HTML ESCAPING, STRING TRUNCATION)
   ========================================================================== */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(str, len = 20) {
  if (!str) return '';
  return str.length > len ? str.slice(0, len) + '…' : str;
}

if (typeof window !== 'undefined') {
  window.escapeHtml = escapeHtml;
  window.truncate = truncate;
}
if (typeof global !== 'undefined') {
  global.escapeHtml = escapeHtml;
  global.truncate = truncate;
}
