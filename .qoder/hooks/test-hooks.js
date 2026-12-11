#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');

function runHook(script, payload) {
  return spawnSync(process.execPath, [path.join(__dirname, script)], {
    cwd: ROOT,
    input: JSON.stringify(payload),
    encoding: 'utf8',
  });
}

const cases = [
  ['guard-bash blocks rm -rf', 'guard-bash.js', { tool_input: { command: 'rm -rf ./public' } }, 2],
  ['guard-bash blocks force push', 'guard-bash.js', { tool_input: { command: 'git push origin main --force' } }, 2],
  ['guard-bash blocks gh pr merge', 'guard-bash.js', { tool_input: { command: 'gh pr merge 1 --auto' } }, 2],
  ['guard-bash blocks gh issue close', 'guard-bash.js', { tool_input: { command: 'gh issue close 2' } }, 2],
  ['guard-bash blocks reading .env', 'guard-bash.js', { tool_input: { command: 'cat .env' } }, 2],
  ['guard-bash allows .env.example', 'guard-bash.js', { tool_input: { command: 'cat .env.example' } }, 0],
  ['guard-bash allows normal npm test', 'guard-bash.js', { tool_input: { command: 'npm test' } }, 0],
  ['protect-files blocks reading .env', 'protect-files.js', { tool_name: 'Read', cwd: ROOT, tool_input: { file_path: '.env' } }, 2],
  ['protect-files allows reading .env.example', 'protect-files.js', { tool_name: 'Read', cwd: ROOT, tool_input: { file_path: '.env.example' } }, 0],
  ['protect-files blocks editing evidence/before', 'protect-files.js', { tool_name: 'Edit', cwd: ROOT, tool_input: { file_path: 'evidence/before/mobile.png' } }, 2],
  ['protect-files allows reading evidence/before', 'protect-files.js', { tool_name: 'Read', cwd: ROOT, tool_input: { file_path: 'evidence/before/mobile.png' } }, 0],
  ['protect-files allows editing src/crm-core.js', 'protect-files.js', { tool_name: 'Edit', cwd: ROOT, tool_input: { file_path: 'src/crm-core.js' } }, 0],
];

let passed = 0;
for (const [name, script, payload, expected] of cases) {
  const res = runHook(script, payload);
  assert.equal(res.status, expected, `${name}: expected ${expected}, got ${res.status} (${res.stderr})`);
  passed += 1;
}
console.log(`[hooks] ${passed}/${cases.length} security & approval hook tests passed.`);
