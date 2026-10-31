/**
 * DevArena Studio - Compiler Validation Rule Test
 * scripts/test_compiler_validation_rules.js
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const COMPILER = path.join(ROOT, 'scripts', 'compile_presets.js');
const DUMMY_DIR = path.join(ROOT, 'presets', 'core', '__dummy_test__');

function testRule(description, setupFn, expectErrorSnippet) {
  try {
    setupFn();
    const res = spawnSync('node', [COMPILER], { cwd: ROOT, encoding: 'utf-8' });
    const output = (res.stdout || '') + (res.stderr || '');
    const failedAsExpected = res.status !== 0 && output.includes(expectErrorSnippet);
    if (failedAsExpected) {
      console.log(`✓ PASS: ${description} (rejected with code ${res.status})`);
      return true;
    } else {
      console.error(`✗ FAIL: ${description}`);
      console.error(`Exit: ${res.status}, Output: ${output}`);
      return false;
    }
  } finally {
    if (fs.existsSync(DUMMY_DIR)) {
      fs.rmSync(DUMMY_DIR, { recursive: true, force: true });
    }
  }
}

let allPassed = true;
console.log('Testing Compiler Validation Rules:\n');

// 1. Missing meta.json
allPassed = testRule(
  'Rejects directory with missing meta.json',
  () => {
    fs.mkdirSync(DUMMY_DIR, { recursive: true });
    fs.writeFileSync(path.join(DUMMY_DIR, 'code.py'), 'print("hi")');
  },
  'Missing meta.json'
) && allPassed;

// 2. Missing code.py
allPassed = testRule(
  'Rejects directory with missing code.py',
  () => {
    fs.mkdirSync(DUMMY_DIR, { recursive: true });
    fs.writeFileSync(path.join(DUMMY_DIR, 'meta.json'), JSON.stringify({
      id: 'dummy',
      folder: '__dummy_test__',
      title: 'Dummy',
      category: 'core',
      engine: 'instant'
    }));
  },
  'Missing code.py'
) && allPassed;

// 3. Duplicate ID
allPassed = testRule(
  'Rejects duplicate preset ID',
  () => {
    fs.mkdirSync(DUMMY_DIR, { recursive: true });
    fs.writeFileSync(path.join(DUMMY_DIR, 'meta.json'), JSON.stringify({
      id: 'baseTax', // duplicate!
      folder: '__dummy_test__',
      title: 'Duplicate baseTax',
      category: 'core',
      engine: 'instant'
    }));
    fs.writeFileSync(path.join(DUMMY_DIR, 'code.py'), 'print("dup")');
  },
  'Duplicate preset id'
) && allPassed;

// 4. Folder mismatch
allPassed = testRule(
  'Rejects folder name mismatch in meta.json',
  () => {
    fs.mkdirSync(DUMMY_DIR, { recursive: true });
    fs.writeFileSync(path.join(DUMMY_DIR, 'meta.json'), JSON.stringify({
      id: 'dummyMismatch',
      folder: 'wrong_folder_name',
      title: 'Mismatch',
      category: 'core',
      engine: 'instant'
    }));
    fs.writeFileSync(path.join(DUMMY_DIR, 'code.py'), 'print("test")');
  },
  'Folder name mismatch'
) && allPassed;

// Clean up compiler state
spawnSync('node', [COMPILER], { cwd: ROOT });

if (allPassed) {
  console.log('\n✅ All compiler validation rules verified successfully!');
} else {
  process.exit(1);
}
