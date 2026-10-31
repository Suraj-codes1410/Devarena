/**
 * DevArena Studio - Pixel & Cryptographic Screenshot Comparison Tool
 * scripts/compare_screenshots_pixels.js
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const SCREENSHOT_DIR = path.join(ROOT, 'screenshots');

const FILE_A = path.join(SCREENSHOT_DIR, 'screenshot_dev_version_styling.png');
const FILE_B = path.join(SCREENSHOT_DIR, 'screenshot_dist_standalone_styling.png');

function getSha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function parsePngChunks(buf) {
  // Check PNG signature: 89 50 4E 47 0D 0A 1A 0A
  const sig = buf.slice(0, 8);
  if (!sig.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    throw new Error('Not a valid PNG file');
  }

  let offset = 8;
  const chunks = [];
  let width = 0;
  let height = 0;
  const idatBuffers = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.slice(offset + 8, offset + 8 + length);
    const crc = buf.readUInt32BE(offset + 8 + length);

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
    } else if (type === 'IDAT') {
      idatBuffers.push(data);
    }

    chunks.push({ type, length });
    offset += 12 + length;
  }

  // Decompress raw pixel data from combined IDAT chunks
  const combinedIdat = Buffer.concat(idatBuffers);
  const rawPixelData = zlib.inflateSync(combinedIdat);

  return { width, height, chunks, rawPixelData, totalBytes: buf.length };
}

function compareScreenshots() {
  console.log('================================================================');
  console.log(' Screenshot Parity Analysis: Dev vs Standalone dist/index.html');
  console.log('================================================================\n');

  if (!fs.existsSync(FILE_A) || !fs.existsSync(FILE_B)) {
    console.error('❌ Screenshot files missing!');
    process.exit(1);
  }

  const bufA = fs.readFileSync(FILE_A);
  const bufB = fs.readFileSync(FILE_B);

  console.log(`1. Image File Sizes:`);
  console.log(`   - Dev Screenshot:        ${bufA.length} bytes`);
  console.log(`   - Standalone Screenshot: ${bufB.length} bytes`);

  // 1. Cryptographic SHA-256 Hash
  const hashA = getSha256(bufA);
  const hashB = getSha256(bufB);
  console.log(`\n2. Cryptographic SHA-256 Hashes:`);
  console.log(`   - Dev Hash:        ${hashA}`);
  console.log(`   - Standalone Hash: ${hashB}`);
  const hashesIdentical = (hashA === hashB);
  console.log(`   - Hashes Identical: ${hashesIdentical ? '✓ YES (Exact byte match)' : 'DIFFERENT'}`);

  // 2. Binary Buffer Comparison
  const bufDiff = Buffer.compare(bufA, bufB);
  console.log(`\n3. Binary Buffer Compare Result: ${bufDiff} (0 = byte-for-byte identical)`);

  // 3. Pixel-level Decompressed Scan
  console.log(`\n4. Pixel-Level Decompressed Raster Analysis:`);
  const pngA = parsePngChunks(bufA);
  const pngB = parsePngChunks(bufB);

  console.log(`   - Dimensions (A): ${pngA.width} x ${pngA.height}`);
  console.log(`   - Dimensions (B): ${pngB.width} x ${pngB.height}`);
  console.log(`   - Raw Decompressed Raster Data Size (A): ${pngA.rawPixelData.length} bytes`);
  console.log(`   - Raw Decompressed Raster Data Size (B): ${pngB.rawPixelData.length} bytes`);

  const totalPixels = pngA.width * pngA.height;
  let mismatchedBytes = 0;
  const minLen = Math.min(pngA.rawPixelData.length, pngB.rawPixelData.length);

  for (let i = 0; i < minLen; i++) {
    if (pngA.rawPixelData[i] !== pngB.rawPixelData[i]) {
      mismatchedBytes++;
    }
  }

  console.log(`   - Total Pixels Checked: ${totalPixels.toLocaleString()}`);
  console.log(`   - Mismatched Raster Bytes: ${mismatchedBytes}`);

  console.log('\n================================================================');
  if (hashesIdentical && bufDiff === 0 && mismatchedBytes === 0) {
    console.log('✅ VERIFIED: 100% BIT-FOR-BIT & PIXEL-FOR-PIXEL IDENTICAL!');
    console.log('================================================================');
  } else {
    console.error(`❌ Visual discrepancy found! Mismatches: ${mismatchedBytes}`);
    process.exit(1);
  }
}

compareScreenshots();
