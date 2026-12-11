#!/usr/bin/env node
'use strict';

// PreToolUse(Read|Write|Edit|...) 檔案保護：
// 1) 阻擋讀寫 .env / *.pem / *.key / secrets/（.env.example 例外）
// 2) 阻擋寫工具竄改 evidence/before/ 凍結基線與 test/acceptance/ 驗收測試
const path = require('node:path');

const WRITE_TOOLS = /^(Write|Edit|create_file|search_replace|edit_file|delete_file|MultiEdit)$/;

function candidatePaths(input) {
  const ti = input.tool_input || {};
  return [
    ti.file_path,
    ti.path,
    ti.target_file,
    ti.filePath,
    ti.notebook_path,
    process.env.QODER_TOOL_INPUT_FILE_PATH,
  ].filter((p) => typeof p === 'string' && p.trim());
}

function isSecret(p) {
  const base = path.basename(p);
  if (base === '.env.example') return false;
  return base === '.env' || base.startsWith('.env.') || /\.(pem|key)$/i.test(base) || /(^|[\\/])secrets([\\/]|$)/.test(p);
}

function isProtectedBaseline(p, cwd) {
  const baseDir = cwd || process.cwd();
  const rel = path.relative(baseDir, path.resolve(baseDir, p)).split(path.sep).join('/');
  return rel.startsWith('test/acceptance/') || rel.startsWith('evidence/before/');
}

let raw = '';
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  let input = {};
  try {
    input = JSON.parse(raw || '{}');
  } catch {
    process.exit(0);
  }
  const tool = String(input.tool_name || process.env.QODER_TOOL_NAME || '');
  for (const p of candidatePaths(input)) {
    if (isSecret(p)) {
      process.stderr.write(`[ApexCRM 檔案保護] 禁止存取機密檔案：${p}\n請讀取 .env.example 或由人工透過環境變數提供。\n`);
      process.exit(2);
    }
    if (WRITE_TOOLS.test(tool) && isProtectedBaseline(p, input.cwd)) {
      process.stderr.write(`[ApexCRM 檔案保護] 禁止修改凍結基線或驗收測試：${p}\n請修改實作程式碼以符合驗收標準。\n`);
      process.exit(2);
    }
  }
  process.exit(0);
});
