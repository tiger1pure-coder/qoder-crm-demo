#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DIST_DIR = path.join(ROOT, 'dist');

fs.rmSync(DIST_DIR, { recursive: true, force: true });
fs.mkdirSync(DIST_DIR, { recursive: true });
fs.cpSync(PUBLIC_DIR, DIST_DIR, { recursive: true });
fs.writeFileSync(path.join(DIST_DIR, '.nojekyll'), '');
fs.writeFileSync(
  path.join(DIST_DIR, 'build-meta.json'),
  `${JSON.stringify({ service: 'apex-crm', builtAt: new Date().toISOString() }, null, 2)}\n`
);
console.log(`[build] Packaged static site into ${DIST_DIR}`);
