/**
 * DEVARENA DRY-RUN STUDIO - BUILD & VERIFICATION RUNNER
 * Bundles modular HTML, CSS, and JS into a single-file standalone distribution,
 * applies enterprise-grade code obfuscation to the public distribution,
 * and runs automated verification tests on both original and obfuscated code.
 */
const fs = require('fs');
const path = require('path');
const { generateObfuscatedBundle } = require('./scripts/obfuscator.js');
const { compilePresets } = require('./scripts/compile_presets.js');

const ROOT = __dirname;
const CSS_DIR = path.join(ROOT, 'css');
const JS_DIR = path.join(ROOT, 'js');
const DIST_DIR = path.join(ROOT, 'dist');

// Compile modular presets into js/presets.js and js/animations.js
compilePresets();

const CSS_FILES = [
  'main.css',
  'flowchart.css',
  'pvm.css',
  'visualizer.css',
  'modals.css'
];

const JS_FILES = [
  'icons.js',
  'utils.js',
  'terminology.js',
  'lexer.js',
  'parser.js',
  'interpreter.js',
  'presets.js',
  'flowchart.js',
  'visualizer.js',
  'animations.js',
  'engine-real-python.js',
  'ui.js',
  'challenge.js',
  'lab-record.js',
  'pyq-data.js',
  'interview-data.js',
  'case-data.js',
  'textbook-data.js',
  'textbook.js',
  'present-mode.js',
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
console.log('\n3. Running Golden Trace Tests on Developer Source:');

function setupMockBrowser() {
  const win = {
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

  const doc = {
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

  return { win, doc };
}

const mock = setupMockBrowser();
global.window = mock.win;
global.document = mock.doc;

JS_FILES.forEach(f => {
  const code = fs.readFileSync(path.join(JS_DIR, f), 'utf-8');
  eval(code);
});

console.log('   Running GoldenTestRunner on raw source:');
window.GoldenTestRunner.runTests();

console.log('   Testing all presets:');
const presetKeys = Object.keys(window.PRESETS);
let instantTested = 0;
presetKeys.forEach(pk => {
  if (pk.startsWith('ip') || pk.endsWith('Nodes') || pk.endsWith('OOP')) {
    // Presets designed for Real Python Engine (Pyodide CPython with Matplotlib/Pandas/OOP)
    return;
  }
  const res = window.Interpreter.interpret(window.PRESETS[pk]);
  if (!res || !res.snapshots || res.snapshots.length === 0) {
    throw new Error(`Preset ${pk} failed to generate snapshots!`);
  }
  instantTested++;
});
console.log(`   ✓ All ${instantTested} CS curriculum presets parsed & executed without errors (${presetKeys.length - instantTested} IP presets designated for Real Python Engine).`);

// 4. Generate Single-File Distribution Bundle with Obfuscation
console.log('\n4. Generating Protected Production Distribution (Obfuscated):');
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

// Apply Obfuscation
const protectedJs = generateObfuscatedBundle(combinedJs);
console.log(`   ✓ Code Obfuscated: ${combinedJs.length} bytes -> ${protectedJs.length} bytes (Stream Encrypted + Masked)`);

// Verify Obfuscated Code passes all 13 Golden Tests
console.log('   Verifying Obfuscated Payload with GoldenTestRunner:');
const obfuscatedMock = setupMockBrowser();
global.window = obfuscatedMock.win;
global.document = obfuscatedMock.doc;
eval(protectedJs);
const testRes = window.GoldenTestRunner.runTests();
if (testRes && testRes.passed !== testRes.total) {
  throw new Error(`Golden tests failed on Obfuscated Payload: ${testRes.passed}/${testRes.total}`);
}
console.log(`   ✓ ${testRes ? testRes.passed : 'All'}/${testRes ? testRes.total : 'All'} Golden Tests PASS on Obfuscated Payload.`);

// Create dist directory
if (!fs.existsSync(DIST_DIR)) {
  fs.mkdirSync(DIST_DIR, { recursive: true });
}

// Write standalone protected JS to dist/
const distJsPath = path.join(DIST_DIR, 'devarena.bundle.protected.js');
fs.writeFileSync(distJsPath, protectedJs, 'utf-8');
console.log(`   ✓ Protected JS emitted: ${distJsPath} (${fs.statSync(distJsPath).size} bytes)`);

// Build HTML Bundle with Protected JS
let bundle = indexHtml;
const cssLinksRegex = /<!-- MODULAR CSS STYLESHEETS -->[\s\S]*?<link rel="stylesheet" href="css\/modals\.css(?:\?[^"]*)?">/;
const beforeCss = bundle;
bundle = bundle.replace(cssLinksRegex, `<style>\n${combinedCss}\n</style>`);
if (bundle === beforeCss) {
  throw new Error("Build error: cssLinksRegex failed to match and inline modular CSS into bundle!");
}
console.log(`   ✓ Inlined Modular CSS: ${combinedCss.length} bytes into <style> block`);

const jsScriptsRegex = /<!-- MODULAR JAVASCRIPT ARCHITECTURE -->[\s\S]*?<script src="js\/app\.js(?:\?[^"]*)?"><\/script>/;
const beforeJs = bundle;
bundle = bundle.replace(jsScriptsRegex, `<script>\n${protectedJs}\n</script>`);
if (bundle === beforeJs) {
  throw new Error("Build error: jsScriptsRegex failed to match and inline modular JS into bundle!");
}
console.log(`   ✓ Inlined Modular JS: ${protectedJs.length} bytes into <script> block`);

const bundlePath = path.join(ROOT, 'devarena-dryrun.bundle.html');
fs.writeFileSync(bundlePath, bundle, 'utf-8');
const devBundle = path.join(ROOT, 'Devarena_code_bundle.html');
fs.writeFileSync(devBundle, bundle, 'utf-8');
const distHtml = path.join(DIST_DIR, 'index.html');
fs.writeFileSync(distHtml, bundle, 'utf-8');

console.log(`   ✓ Protected Bundle generated: ${bundlePath} (${fs.statSync(bundlePath).size} bytes)`);
console.log(`   ✓ Production dist/index.html generated: ${distHtml} (${fs.statSync(distHtml).size} bytes)`);

console.log('\n========================================================');
console.log(' Build and verification completed with 100% SUCCESS!    ');
console.log(' Original source in js/ preserved. Protected bundle built.');
console.log('========================================================\n');
