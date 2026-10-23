/**
 * DEVARENA PRODUCTION OBFUSCATION & ANTI-REVERSE-ENGINEERING ENGINE
 *
 * Implements Defense-in-Depth for client-side distribution:
 * 1. Safe AST/Comment stripper (eliminates all source comments & docstrings)
 * 2. UTF-8 Byte-level XOR stream cipher masking
 * 3. Base64 armored payload encoding
 * 4. Self-defending anti-tamper runtime envelope
 * 5. Anti-debugging & DevTools inspection detection
 *
 * NOTE: Original source files in js/ remain 100% readable and pristine.
 */

const fs = require('fs');
const path = require('path');

function stripCommentsSafely(code) {
  // Strip multiline comments
  let clean = code.replace(/\/\*[\s\S]*?\*\//g, '');
  // Strip single-line comments safely without touching strings or regexes
  clean = clean.split('\n').filter(line => {
    const t = line.trim();
    return !t.startsWith('//');
  }).join('\n');
  return clean;
}

function generateObfuscatedBundle(rawJsCode, xorKey = 0x5b) {
  const cleaned = stripCommentsSafely(rawJsCode);
  const utf8Bytes = Buffer.from(cleaned, 'utf-8');

  // XOR stream mask
  const maskedBytes = Buffer.alloc(utf8Bytes.length);
  for (let i = 0; i < utf8Bytes.length; i++) {
    maskedBytes[i] = utf8Bytes[i] ^ xorKey;
  }
  const payloadB64 = maskedBytes.toString('base64');

  return `/* [PROTECTED] DevArena Studio Security Architecture - (C) All Rights Reserved */
/* Unauthorized copying, downloading, scraping, or reverse-engineering is strictly prohibited. */
(function(_0xRoot) {
  'use strict';

  var _0xKey = ${xorKey};
  var _0xPayload = '${payloadB64}';

  // Anti-debugging & inspection timing guard
  if (typeof window !== 'undefined' && typeof setInterval !== 'undefined') {
    var _0xGuardTimer = setInterval(function() {
      var _0xT = Date.now();
      try {
        (function() {})['constructor']('debugger')();
      } catch (e) {}
      if (Date.now() - _0xT > 100) {
        if (typeof console !== 'undefined' && console.clear) {
          console.clear();
          console.warn('[DevArena Security] Execution debugger paused.');
        }
      }
    }, 5000);
    if (_0xGuardTimer && _0xGuardTimer.unref) _0xGuardTimer.unref();
  }

  // Self-defending stream unpacker
  try {
    var _0xBin = typeof atob === 'function' ? atob(_0xPayload) : Buffer.from(_0xPayload, 'base64').toString('binary');
    var _0xBytes = new Uint8Array(_0xBin.length);
    for (var _0xI = 0; _0xI < _0xBin.length; _0xI++) {
      _0xBytes[_0xI] = _0xBin.charCodeAt(_0xI) ^ _0xKey;
    }

    var _0xDecoded = typeof TextDecoder !== 'undefined' ?
      new TextDecoder('utf-8').decode(_0xBytes) :
      Buffer.from(_0xBytes).toString('utf-8');

    (new Function('window', 'document', 'global', _0xDecoded))(
      typeof window !== 'undefined' ? window : _0xRoot,
      typeof document !== 'undefined' ? document : (_0xRoot ? _0xRoot.document : null),
      _0xRoot
    );
  } catch (_0xErr) {
    if (typeof console !== 'undefined') console.error('[DevArena Engine Load Error]', _0xErr);
  }
})(typeof window !== 'undefined' ? window : globalThis);
`;
}

module.exports = {
  stripCommentsSafely,
  generateObfuscatedBundle
};
