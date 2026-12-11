#!/usr/bin/env node
'use strict';

// PostToolUse 稽核日誌：記錄每次寫入／編輯動作到 .qoder/audit/changes.jsonl（不含檔案內容與機密）
const fs = require('node:fs');
const path = require('node:path');

let raw = '';
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  try {
    const input = JSON.parse(raw || '{}');
    const ti = input.tool_input || {};
    const cwd = input.cwd || process.cwd();
    const file = ti.file_path || ti.path || ti.target_file || process.env.QODER_TOOL_INPUT_FILE_PATH || '';
    const dir = path.join(cwd, '.qoder', 'audit');
    fs.mkdirSync(dir, { recursive: true });
    const entry = {
      ts: new Date().toISOString(),
      session: input.session_id || process.env.QODER_SESSION_ID || '',
      tool: input.tool_name || process.env.QODER_TOOL_NAME || '',
      file: file ? path.relative(cwd, path.resolve(cwd, file)).split(path.sep).join('/') : '',
    };
    fs.appendFileSync(path.join(dir, 'changes.jsonl'), `${JSON.stringify(entry)}\n`);
  } catch {
    // 稽核失敗不影響主流程
  }
  process.exit(0);
});
