#!/usr/bin/env node
'use strict';

// PreToolUse(Bash) 安全與審批紅線：exit 2 表示阻斷，stderr 會回傳給 Qoder Agent
const RULES = [
  {
    re: /\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r|--recursive\s+--force|--force\s+--recursive)\b/,
    why: '禁止 rm -rf 強制刪除',
    hint: '列出目標檔案交由人工確認後再清理',
  },
  {
    re: /\bgit\s+push\b.*(\s--force(-with-lease)?\b|\s-f\b)/,
    why: '禁止強制推送 (git push --force)',
    hint: '請使用一般 git push，衝突時先同步遠端分支',
  },
  {
    re: /\bgit\s+reset\s+--hard\b/,
    why: '禁止 git reset --hard',
    hint: '改用 git stash 或 git restore <file> 精確還原',
  },
  {
    re: /\bgh\s+pr\s+merge\b/,
    why: '禁止 Agent 自動合併 PR（須保留人工審批）',
    hint: '請建立 PR 並回填證據，由人工檢視後合併',
  },
  {
    re: /\bgh\s+issue\s+close\b/,
    why: '禁止 Agent 自動關閉工單（須保留人工審批）',
    hint: '請在工單評論回填驗收證據，由人工確認後關閉',
  },
  {
    re: /(^|[\s;&|<>"'=])(\S*\/)?\.env(\.[\w.-]+)?(\s|$|["';|&])/,
    why: '禁止讀取或修改 .env 機密檔案',
    hint: '需要檢視欄位請讀取 .env.example',
  },
  {
    re: /\.(pem|key)\b|(^|\s|\/)secrets\//,
    why: '禁止存取私鑰或 secrets/ 目錄',
    hint: '金鑰請由人工透過環境變數注入',
  },
];

let raw = '';
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  let input = {};
  try {
    input = JSON.parse(raw || '{}');
  } catch {
    process.exit(0);
  }
  const command = String((input.tool_input && input.tool_input.command) || '');
  const checked = command.replace(/\.env\.example\b/g, 'ENV_EXAMPLE');
  const hit = RULES.find((r) => r.re.test(checked));
  if (!hit) process.exit(0);
  process.stderr.write(`[ApexCRM 安全紅線] 已攔截：${hit.why}\n指令：${command}\n建議：${hit.hint}\n`);
  process.exit(2);
});
