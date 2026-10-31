/**
 * DevArena Studio - Preset & Animation Compiler
 * scripts/compile_presets.js
 *
 * Discovers modular presets from presets/, validates metadata and Python source,
 * and compiles them into runtime registries (js/presets.js and js/animations.js).
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PRESETS_DIR = path.join(ROOT, 'presets');
const JS_DIR = path.join(ROOT, 'js');

const CATEGORY_ORDER = ['core', 'algorithms', 'data_structures', 'ip'];

// Canonical key ordering to guarantee exact compatibility with existing PRESETS
const PRESET_KEY_ORDER = [
  'starPattern',
  'nestedLoops',
  'baseTax',
  'ifElse',
  'aliasing',
  'funcCall',
  'recursion',
  'whileLoop',
  'linearSearch',
  'binarySearch',
  'bubbleSort',
  'selectionSort',
  'insertionSort',
  'quickSort',
  'mergeSort',
  'stackDS',
  'queueDS',
  'graphBFS',
  'graphDFS',
  'graphBFSNodes',
  'graphDFSOOP',
  'nextGreater',
  'ipBarChart',
  'ipLinePlot',
  'ipHistogram',
  'ipPandasPlot'
];

function compilePresets() {
  const startTime = Date.now();
  console.log('========================================================');
  console.log(' DevArena Studio - Presets & Animations Compiler');
  console.log('========================================================\n');

  if (!fs.existsSync(PRESETS_DIR)) {
    throw new Error(`Presets directory not found at: ${PRESETS_DIR}`);
  }

  const discoveredPresets = new Map();
  const animations = [];
  const errors = [];

  // 1. Scan categories and directories
  const categories = fs.readdirSync(PRESETS_DIR).filter(item => {
    return fs.statSync(path.join(PRESETS_DIR, item)).isDirectory();
  });

  // Sort categories according to CATEGORY_ORDER
  categories.sort((a, b) => {
    const idxA = CATEGORY_ORDER.indexOf(a);
    const idxB = CATEGORY_ORDER.indexOf(b);
    return (idxA !== -1 ? idxA : 99) - (idxB !== -1 ? idxB : 99);
  });

  for (const cat of categories) {
    const catPath = path.join(PRESETS_DIR, cat);
    const presetFolders = fs.readdirSync(catPath).filter(item => {
      return fs.statSync(path.join(catPath, item)).isDirectory();
    }).sort();

    for (const folder of presetFolders) {
      const folderPath = path.join(catPath, folder);
      const metaPath = path.join(folderPath, 'meta.json');
      const codePath = path.join(folderPath, 'code.py');
      const animPath = path.join(folderPath, 'animation.js');

      // Validate meta.json
      if (!fs.existsSync(metaPath)) {
        errors.push(`Missing meta.json in ${folderPath}`);
        continue;
      }

      let meta;
      try {
        meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
      } catch (err) {
        errors.push(`Invalid JSON in ${metaPath}: ${err.message}`);
        continue;
      }

      // Validate required metadata fields
      const requiredFields = ['id', 'folder', 'title', 'category', 'engine'];
      for (const field of requiredFields) {
        if (!meta[field]) {
          errors.push(`Missing required field '${field}' in ${metaPath}`);
        }
      }

      if (meta.folder !== folder) {
        errors.push(`Folder name mismatch in ${metaPath}: expected '${folder}', got '${meta.folder}'`);
      }

      if (discoveredPresets.has(meta.id)) {
        errors.push(`Duplicate preset id '${meta.id}' found in ${folderPath} (already registered by ${discoveredPresets.get(meta.id).folderPath})`);
      }

      // Validate code.py
      if (!fs.existsSync(codePath)) {
        errors.push(`Missing code.py in ${folderPath}`);
        continue;
      }

      const pythonCode = fs.readFileSync(codePath, 'utf-8');
      if (!pythonCode.trim()) {
        errors.push(`Empty code.py in ${folderPath}`);
      }

      // Store preset record
      discoveredPresets.set(meta.id, {
        id: meta.id,
        meta,
        folderPath,
        code: pythonCode,
        category: cat
      });

      // Check animation.js
      if (fs.existsSync(animPath)) {
        const animContent = fs.readFileSync(animPath, 'utf-8');
        animations.push({
          id: meta.id,
          animPath,
          content: animContent
        });
      }
    }
  }

  if (errors.length > 0) {
    console.error(`❌ Preset Compilation Failed with ${errors.length} error(s):`);
    errors.forEach(e => console.error(`   - ${e}`));
    process.exit(1);
  }

  console.log(`✓ Discovered & Validated ${discoveredPresets.size} presets across ${categories.length} categories.`);
  console.log(`✓ Discovered & Validated ${animations.length} custom animation modules.`);

  // 2. Generate js/presets.js
  // Ensure all keys from PRESET_KEY_ORDER exist, plus any additional
  const allKeys = [...PRESET_KEY_ORDER];
  for (const k of discoveredPresets.keys()) {
    if (!allKeys.includes(k)) allKeys.push(k);
  }

  const presetEntries = [];
  const metaEntries = [];

  for (const k of allKeys) {
    const item = discoveredPresets.get(k);
    if (!item) {
      console.warn(`⚠️ Warning: Canonical preset '${k}' was not found in presets/ directory!`);
      continue;
    }
    // Escape backticks and standard substitutions for safe template literal inclusion
    const escapedCode = item.code.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
    presetEntries.push(`      ${item.id}: \`${escapedCode}\``);
    metaEntries.push(`  ${JSON.stringify(item.id)}: ${JSON.stringify(item.meta, null, 2).replace(/\n/g, '\n  ')}`);
  }

  const presetsJsContent = `/* ==========================================================================
   MODULE 5: PRESETS & CURRICULUM EXAMPLES
   Generated automatically by scripts/compile_presets.js from presets/
   ========================================================================== */
const PRESETS = {
${presetEntries.join(',\n\n')}
};

const PRESET_METADATA = {
${metaEntries.join(',\n')}
};

if (typeof window !== 'undefined') {
  window.PRESETS = PRESETS;
  window.PRESET_METADATA = PRESET_METADATA;
}
if (typeof global !== 'undefined') {
  global.PRESETS = PRESETS;
  global.PRESET_METADATA = PRESET_METADATA;
}
`;

  const outPresetsPath = path.join(JS_DIR, 'presets.js');
  fs.writeFileSync(outPresetsPath, presetsJsContent, 'utf-8');
  console.log(`✓ Emitted ${outPresetsPath} (${fs.statSync(outPresetsPath).size} bytes)`);

  // 3. Generate js/animations.js
  const animPluginsCode = animations.map(a => {
    return `/* --- Animation: ${a.id} --- */\n${a.content}`;
  }).join('\n\n');

  const animationsJsContent = `/**
 * DevArena Studio - Modular Animations Registry
 * Generated automatically by scripts/compile_presets.js from presets/
 */
(function(root) {
  const DevArenaAnimations = {};

  if (typeof window !== 'undefined') {
    window.DevArenaAnimations = DevArenaAnimations;
  }
  if (typeof global !== 'undefined') {
    global.DevArenaAnimations = DevArenaAnimations;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DevArenaAnimations;
  }
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));

${animPluginsCode}
`;

  const outAnimPath = path.join(JS_DIR, 'animations.js');
  fs.writeFileSync(outAnimPath, animationsJsContent, 'utf-8');
  console.log(`✓ Emitted ${outAnimPath} (${fs.statSync(outAnimPath).size} bytes)`);

  const duration = Date.now() - startTime;
  console.log(`\n✅ Preset & Animation compilation completed in ${duration}ms!`);
  return { presetCount: discoveredPresets.size, animationCount: animations.length, duration };
}

if (require.main === module) {
  compilePresets();
}

module.exports = { compilePresets };
