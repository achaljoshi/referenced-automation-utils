#!/usr/bin/env node
'use strict';
/**
 * Tells whether a packaged .tgz was built from the source a repo has NOW.
 *
 *   node scripts/package-source.js write <package folder> <tarball>    after packing: records the source next to the tarball
 *   node scripts/package-source.js check <package folder> <tarball>    exit 0: built from this source; exit 1: it was not (or nobody knows)
 *
 * Local setup (setup.sh / setup.bat --local) used to reuse a tarball as soon as its VERSION matched. Code that changed without a
 * version bump - every `git pull` during development - was then silently ignored. The record is a fingerprint of the files the package
 * is built from, kept in <tarball>.source. Line endings do not count, so Windows and macOS clones of one commit agree.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

/** Everything the package is built from: src, the TypeScript settings, package.json and what package.json ships besides dist. */
function sourceFiles(folder) {
  const shipped = JSON.parse(fs.readFileSync(path.join(folder, 'package.json'), 'utf8')).files ?? [];
  const settings = fs.readdirSync(folder).filter((name) => /^tsconfig.*\.json$/.test(name));
  const found = new Set();
  const add = (relative) => {
    const full = path.join(folder, relative);
    if (!fs.existsSync(full)) return;
    if (fs.statSync(full).isDirectory()) for (const name of fs.readdirSync(full)) add(`${relative}/${name}`);
    else found.add(relative);
  };
  for (const entry of ['package.json', 'src', ...settings, ...shipped.filter((name) => name !== 'dist')]) add(entry);
  return [...found].sort();
}

function fingerprint(folder) {
  const hash = crypto.createHash('sha256');
  for (const file of sourceFiles(folder)) {
    const text = fs.readFileSync(path.join(folder, file)).toString('latin1').replace(/\r\n/g, '\n');
    hash.update(`${file}\0${text.length}\0${text}\0`, 'latin1');
  }
  return hash.digest('hex');
}

const [command, folder, tarball] = process.argv.slice(2);
if (!['write', 'check'].includes(command) || !folder || !tarball) {
  process.stderr.write('usage: node scripts/package-source.js write | check <package folder> <tarball>\n');
  process.exit(2);
}
const record = `${tarball}.source`;
if (command === 'write') {
  fs.writeFileSync(record, `${fingerprint(folder)}\n`);
} else {
  const known = fs.existsSync(tarball) && fs.existsSync(record);
  process.exit(known && fs.readFileSync(record, 'utf8').trim() === fingerprint(folder) ? 0 : 1);
}
