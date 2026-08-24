#!/usr/bin/env node
/**
 * Fails when a generated file has been hand-edited.
 *
 * Baseline is `.magmonium/emitted.json`, written by every Save and Download.
 * Run by CI before lint, so the message is "you edited generated code" rather
 * than a lint error in a file you cannot usefully fix.
 */
const fs = require('fs');
const path = require('path');

const MANIFEST = path.resolve('.magmonium/emitted.json');

if (!fs.existsSync(MANIFEST)) {
  console.log('[verify-generated] no .magmonium/emitted.json — nothing to check.');
  process.exit(0);
}

/** FNV-1a twice, different offset bases, 64 bits of hex. Matches the editor. */
function fnv64(body) {
  const once = (offset) => {
    let hash = offset;
    for (let i = 0; i < body.length; i++) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(16).padStart(8, '0');
  };
  return once(0x811c9dc5) + once(0x01000193);
}

let manifest;
try {
  manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
} catch (error) {
  console.error('[verify-generated] .magmonium/emitted.json is unreadable:', error.message);
  process.exit(1);
}

const expected = (manifest && manifest.files) || {};
const edited = [];
const missing = [];

for (const [rel, digest] of Object.entries(expected)) {
  const file = path.resolve(rel);
  if (!fs.existsSync(file)) {
    missing.push(rel);
    continue;
  }
  if (fnv64(fs.readFileSync(file, 'utf8')) !== digest) edited.push(rel);
}

if (!edited.length && !missing.length) {
  const count = Object.keys(expected).length;
  console.log(`[verify-generated] ${count} generated file(s) unchanged.`);
  process.exit(0);
}

console.error('[verify-generated] generated code does not match the design source.\n');
edited.forEach((rel) => console.error(`  edited:  ${rel}`));
missing.forEach((rel) => console.error(`  missing: ${rel}`));
console.error(
  '\nThese files are rewritten by the next Save or Sync from the editor, so the\n' +
    'change above will be lost. Move it into a file the editor does not own, or\n' +
    'make it in the editor. To accept the current tree as the new baseline,\n' +
    'Save from the editor again.'
);
process.exit(1);
