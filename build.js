/**
 * DEVARENA DRY-RUN STUDIO - BUILD & VERIFICATION RUNNER
 * Bundles modular HTML, CSS, and JS into a single-file standalone distribution,
 * and runs automated verification tests.
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const CSS_DIR = path.join(ROOT, 'css');
const JS_DIR = path.join(ROOT, 'js');

const CSS_FILES = [
  'main.css',
  'flowchart.css',
  'pvm.css',
  'visualizer.css',
  'modals.css'
];

const JS_FILES = [
  'utils.js',
  'terminology.js',
  'lexer.js',
  'parser.js',
  'interpreter.js',
  'presets.js',
  'flowchart.js',
  'visualizer.js',
  'ui.js',
  'challenge.js',
  'lab-record.js',
  'tests.js',
  'app.js'
];

console.log('========================================================');
console.log(' DevArena Dry-Run Studio - Modular Build & Verification ');
console.log('========================================================\n');

// 1. Check all files exist
console.log('1. Checking file existence:');
CSS_FILES.forEach(f => {
  const p = path.join(CSS_DIR, f);
  if (!fs.existsSync(p)) throw new Error(`Missing CSS file: ${f}`);
  console.log(`   ✓ CSS: css/${f} (${fs.statSync(p).size} bytes)`);
});
JS_FILES.forEach(f => {
  const p = path.join(JS_DIR, f);
  if (!fs.existsSync(p)) throw new Error(`Missing JS file: ${f}`);
  console.log(`   ✓ JS:  js/${f} (${fs.statSync(p).size} bytes)`);
});

// 2. Verify CSS brace balance
console.log('\n2. Verifying CSS syntax (brace balance):');
let totalCssOpen = 0, totalCssClose = 0;
CSS_FILES.forEach(f => {
  const content = fs.readFileSync(path.join(CSS_DIR, f), 'utf-8');
  const open = (content.match(/\{/g) || []).length;
  const close = (content.match(/\}/g) || []).length;
  totalCssOpen += open;
  totalCssClose += close;
  if (open !== close) {
    throw new Error(`CSS brace imbalance in ${f}: {=${open}, }=${close}`);
  }
});
console.log(`   ✓ All ${CSS_FILES.length} CSS stylesheets balanced ({=${totalCssOpen}, }=${totalCssClose}, diff=0).`);

// 3. Headless Verification: Load all modules & run golden tests in Node
console.log('\n3. Running Golden Trace Tests & Preset Verifications:');

// Mock browser environment
const window = {
  location: { search: '?test=1' },
  addEventListener: () => {}
};
const elements = {};
function createMockEl(id, tag = 'div') {
  const attrs = {};
  return {
    id: id || '',
    tagName: tag.toUpperCase(),
    value: '',
    textContent: '',
    innerHTML: '',
    style: {},
    setAttribute: (k, v) => { attrs[k] = String(v); },
    getAttribute: (k) => attrs[k] || null,
    removeAttribute: (k) => { delete attrs[k]; },
    classList: {
      _classes: new Set(),
      add: function(c) { this._classes.add(c); },
      remove: function(c) { this._classes.delete(c); },
      contains: function(c) { return this._classes.has(c); },
      toggle: function(c, v) {
        if (v === undefined) {
          if (this._classes.has(c)) this._classes.delete(c); else this._classes.add(c);
        } else {
          if (v) this._classes.add(c); else this._classes.delete(c);
        }
      }
    },
    addEventListener: () => {},
    appendChild: () => {},
    querySelectorAll: () => [],
    querySelector: () => null,
    scrollIntoView: () => {},
    focus: () => {}
  };
}

const document = {
  body: createMockEl('body', 'body'),
  getElementById: (id) => {
    if (!elements[id]) elements[id] = createMockEl(id);
    return elements[id];
  },
  querySelectorAll: () => [],
  querySelector: () => null,
  createElement: (tag) => createMockEl(null, tag),
  addEventListener: () => {}
};

global.window = window;
global.document = document;

JS_FILES.forEach(f => {
  const code = fs.readFileSync(path.join(JS_DIR, f), 'utf-8');
  eval(code);
});

console.log('   Running GoldenTestRunner:');
window.GoldenTestRunner.runTests();

console.log('   Testing all 15 Presets:');
const presetKeys = Object.keys(window.PRESETS);
presetKeys.forEach(pk => {
  const res = window.Interpreter.interpret(window.PRESETS[pk]);
  if (!res || !res.snapshots || res.snapshots.length === 0) {
    throw new Error(`Preset ${pk} failed to generate snapshots!`);
  }
});
console.log(`   ✓ All ${presetKeys.length} curriculum presets parsed & executed without errors.`);

// 4. Generate Single-File Bundle
console.log('\n4. Generating Single-File Distribution Bundle (devarena-dryrun.bundle.html):');
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');

// Combine CSS
const combinedCss = CSS_FILES.map(f => {
  const content = fs.readFileSync(path.join(CSS_DIR, f), 'utf-8');
  return `/* ===== ${f} ===== */\n${content}`;
}).join('\n\n');

// Combine JS
const combinedJs = JS_FILES.map(f => {
  const content = fs.readFileSync(path.join(JS_DIR, f), 'utf-8');
  return `/* ===== ${f} ===== */\n${content}`;
}).join('\n\n');

let bundle = indexHtml;
// Replace CSS links with inline <style>
const cssLinksRegex = /<!-- MODULAR CSS STYLESHEETS -->[\s\S]*?<link rel="stylesheet" href="css\/modals\.css">/;
bundle = bundle.replace(cssLinksRegex, `<style>\n${combinedCss}\n</style>`);

// Replace JS scripts with inline <script>
const jsScriptsRegex = /<!-- MODULAR JAVASCRIPT ARCHITECTURE -->[\s\S]*?<script src="js\/app\.js"><\/script>/;
bundle = bundle.replace(jsScriptsRegex, `<script>\n${combinedJs}\n</script>`);

const bundlePath = path.join(ROOT, 'devarena-dryrun.bundle.html');
fs.writeFileSync(bundlePath, bundle, 'utf-8');
const devBundle = path.join(ROOT, 'Devarena_code_bundle.html');
fs.writeFileSync(devBundle, bundle, 'utf-8');
console.log(`   ✓ Standalone bundle generated: ${bundlePath} (${fs.statSync(bundlePath).size} bytes)`);

console.log('\n========================================================');
console.log(' Build and verification completed with 100% SUCCESS!    ');
console.log('========================================================\n');
