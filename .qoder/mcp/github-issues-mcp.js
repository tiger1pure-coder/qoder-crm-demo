#!/usr/bin/env node
'use strict';

// 零依賴 GitHub Issues & PR MCP Server (stdio, JSON-RPC 2.0)
// - 設定 GITHUB_TOKEN + GITHUB_REPO 時：直連真實 GitHub REST API
// - 未設定時：明確降級讀取 .qoder/issues-seed.json，絕不假裝已連上遠端
// - 安全邊界：僅提供讀工單、回填評論、建立 PR；不提供合併 PR 或關閉工單工具（保留人工審批）

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

const SERVER_INFO = { name: 'apex-crm-github', version: '1.0.0' };
const SUPPORTED = ['2025-06-18', '2025-03-26', '2024-11-05'];
const SEED_FILE = process.env.ISSUES_SEED_FILE || path.join(__dirname, '..', 'issues-seed.json');

function getConfig() {
  return {
    repo: (process.env.GITHUB_REPO || '').trim(),
    token: (process.env.GITHUB_TOKEN || '').trim(),
  };
}

function loadSeed() {
  return JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
}

async function ghApi(endpoint, method = 'GET', body = null) {
  const { repo, token } = getConfig();
  if (!repo || !token) return null;
  const url = `https://api.github.com/repos/${repo}${endpoint}`;
  const res = await fetch(url, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'apex-crm-qoder-mcp/1.0',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`GitHub API ${method} ${endpoint} failed (${res.status}): ${json.message || text}`);
  }
  return json;
}

const TOOLS = [
  {
    name: 'list_issues',
    description: '列出 GitHub 倉庫中的工單（需求與缺陷），取得工單編號、標題、狀態與標籤。',
    inputSchema: {
      type: 'object',
      properties: {
        state: { type: 'string', enum: ['open', 'closed', 'all'], default: 'open' },
      },
    },
  },
  {
    name: 'get_issue',
    description: '依工單編號讀取完整工單描述與驗收標準（Acceptance Criteria）。開始開發前必先呼叫。',
    inputSchema: {
      type: 'object',
      properties: {
        number: { type: 'number', description: 'GitHub Issue 編號，例如 1 或 2' },
      },
      required: ['number'],
    },
  },
  {
    name: 'comment_issue',
    description: '將開發 commit SHA、測試結果與前後對比驗收證據回填至 GitHub 工單評論（不自動關閉工單，保留人工審批）。',
    inputSchema: {
      type: 'object',
      properties: {
        number: { type: 'number', description: 'GitHub Issue 編號' },
        body: { type: 'string', description: 'Markdown 格式的驗收證據與進度回填內容' },
      },
      required: ['number', 'body'],
    },
  },
  {
    name: 'create_pull_request',
    description: '建立 GitHub Pull Request 供人工審查與審批合併（不自動合併）。',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'PR 標題' },
        head: { type: 'string', description: '來源分支名稱，例如 feat/issue-1-csv-export' },
        base: { type: 'string', description: '目標分支，預設 main', default: 'main' },
        body: { type: 'string', description: 'PR 描述（含關聯工單、測試與截圖證據）' },
      },
      required: ['title', 'head', 'body'],
    },
  },
];

async function callTool(name, args = {}) {
  const { repo, token } = getConfig();
  const live = Boolean(repo && token);

  if (name === 'list_issues') {
    if (live) {
      const state = args.state || 'open';
      const items = await ghApi(`/issues?state=${encodeURIComponent(state)}&per_page=30`);
      const issuesOnly = items.filter((i) => !i.pull_request).map((i) => ({
        number: i.number,
        title: i.title,
        state: i.state,
        labels: (i.labels || []).map((l) => l.name),
        url: i.html_url,
      }));
      return { content: [{ type: 'text', text: JSON.stringify({ mode: 'github_live', repo, issues: issuesOnly }, null, 2) }] };
    }
    const local = loadSeed().map(({ number, code, title, state, labels }) => ({ number, code, title, state, labels }));
    return { content: [{ type: 'text', text: JSON.stringify({ mode: 'local_fallback', note: '未設定 GITHUB_TOKEN/GITHUB_REPO，改讀本地 .qoder/issues-seed.json', issues: local }, null, 2) }] };
  }

  if (name === 'get_issue') {
    const num = Number(args.number);
    if (!Number.isInteger(num) || num <= 0) {
      return { isError: true, content: [{ type: 'text', text: '請提供有效的正整數工單編號 number' }] };
    }
    if (live) {
      const i = await ghApi(`/issues/${num}`);
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            mode: 'github_live',
            repo,
            number: i.number,
            title: i.title,
            state: i.state,
            labels: (i.labels || []).map((l) => l.name),
            url: i.html_url,
            body: i.body,
          }, null, 2),
        }],
      };
    }
    const found = loadSeed().find((x) => x.number === num);
    if (!found) return { isError: true, content: [{ type: 'text', text: `本地工單 #${num} 不存在` }] };
    return { content: [{ type: 'text', text: JSON.stringify({ mode: 'local_fallback', ...found }, null, 2) }] };
  }

  if (name === 'comment_issue') {
    const num = Number(args.number);
    const body = String(args.body || '').trim();
    if (!num || !body) return { isError: true, content: [{ type: 'text', text: 'number 與 body 均為必填' }] };
    if (!live) {
      return { isError: true, content: [{ type: 'text', text: '目前為離線模式（缺少 GITHUB_TOKEN / GITHUB_REPO），無法寫入遠端 GitHub 評論。請先設定環境變數。' }] };
    }
    const created = await ghApi(`/issues/${num}/comments`, 'POST', { body });
    return { content: [{ type: 'text', text: JSON.stringify({ mode: 'github_live', comment_url: created.html_url, id: created.id }, null, 2) }] };
  }

  if (name === 'create_pull_request') {
    if (!live) {
      return { isError: true, content: [{ type: 'text', text: '目前為離線模式（缺少 GITHUB_TOKEN / GITHUB_REPO），無法建立遠端 PR。請先設定環境變數。' }] };
    }
    const created = await ghApi('/pulls', 'POST', {
      title: String(args.title || ''),
      head: String(args.head || ''),
      base: String(args.base || 'main'),
      body: String(args.body || ''),
    });
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          mode: 'github_live',
          pr_number: created.number,
          pr_url: created.html_url,
          reminder: 'PR 已建立，請由人工審查與審批合併。',
        }, null, 2),
      }],
    };
  }

  return null;
}

function reply(id, result) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, result })}\n`);
}

function replyError(id, code, message) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } })}\n`);
}

async function handle(msg) {
  const { id, method, params = {} } = msg;
  const isRequest = id !== undefined && id !== null;
  switch (method) {
    case 'initialize': {
      const reqVer = params.protocolVersion;
      return reply(id, {
        protocolVersion: SUPPORTED.includes(reqVer) ? reqVer : SUPPORTED[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: 'ApexCRM GitHub 工單與 PR MCP。開發前用 get_issue 讀取驗收標準；完成後用 create_pull_request 與 comment_issue 回填證據，並保留人工審批。',
      });
    }
    case 'notifications/initialized':
    case 'notifications/cancelled':
      return;
    case 'ping':
      return reply(id, {});
    case 'tools/list':
      return reply(id, { tools: TOOLS });
    case 'tools/call':
      try {
        const result = await callTool(params.name, params.arguments);
        if (!result) return replyError(id, -32602, `Unknown tool: ${params.name}`);
        return reply(id, result);
      } catch (err) {
        return reply(id, { isError: true, content: [{ type: 'text', text: `呼叫失敗：${err.message}` }] });
      }
    default:
      if (isRequest) return replyError(id, -32601, `Method not found: ${method}`);
  }
}

const rl = readline.createInterface({ input: process.stdin });
rl.on('line', (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return replyError(null, -32700, 'Parse error');
  }
  if (Array.isArray(msg)) msg.forEach((m) => { handle(m); });
  else handle(msg);
});
process.stderr.write('[apex-crm-github] MCP ready\n');
