#!/usr/bin/env node
'use strict';

// Stop 品質門禁：Agent 結束任務前必須通過 npm test；防死循環 stop_hook_active=true 放行
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

let raw = '';
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  let input = {};
  try {
    input = JSON.parse(raw || '{}');
  } catch {
    // ignore
  }
  if (input.stop_hook_active === true || input.stop_hook_active === 'true') process.exit(0);

  const cwd = input.cwd || process.cwd();
  if (!fs.existsSync(path.join(cwd, 'package.json'))) process.exit(0);

  const r = spawnSync(process.execPath, ['--test', 'test/crm.test.js'], {
    cwd,
    encoding: 'utf8',
    timeout: 90000,
  });
  if (r.status === 0) process.exit(0);

  const out = `${r.stdout || ''}\n${r.stderr || ''}`;
  const failed = out
    .split('\n')
    .filter((l) => /^not ok\b|^# fail|✖/.test(l.trim()))
    .slice(0, 8)
    .map((l) => `- ${l.trim()}`);
  const reason = `[ApexCRM 品質門禁] 測試未通過，無法結束任務。\n${failed.join('\n') || out.slice(-600)}`;
  process.stdout.write(`${JSON.stringify({ decision: 'block', reason })}\n`);
  process.stderr.write(`${reason}\n`);
  process.exit(2);
});
