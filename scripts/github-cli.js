#!/usr/bin/env node
'use strict';

/**
 * 零依賴 GitHub Issues & PR CLI 工具（供 Qoder 透過 CLI 或開發者本機直接操作真實 GitHub）
 *
 * 用法：
 *   node scripts/github-cli.js list
 *   node scripts/github-cli.js get 1
 *   node scripts/github-cli.js comment 1 --file evidence/acceptance_summary.md
 *   node scripts/github-cli.js pr --title "feat(#1): CSV export" --head feat/issue-1 --body-file evidence/acceptance_summary.md
 */

const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const SEED_FILE = path.join(ROOT, '.qoder', 'issues-seed.json');

function detectRepoFromGit() {
  if (process.env.GITHUB_REPO) return process.env.GITHUB_REPO.trim();
  try {
    const url = execSync('git remote get-url origin', { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const m = url.match(/github\.com[:/]([^/]+\/[^/.]+?)(?:\.git)?$/i);
    return m ? m[1] : '';
  } catch {
    return '';
  }
}

async function api(repo, token, endpoint, method = 'GET', body = null) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'apex-crm-cli/1.0',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`https://api.github.com/repos/${repo}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`GitHub API ${method} ${endpoint} failed (${res.status}): ${data.message || text}`);
  }
  return data;
}

function parseFlag(args, flag) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return '';
  return args[idx + 1];
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const repo = detectRepoFromGit();
  const token = (process.env.GITHUB_TOKEN || '').trim();

  if (cmd === 'list') {
    if (repo) {
      try {
        const items = await api(repo, token, '/issues?state=open&per_page=20');
        const list = items.filter((i) => !i.pull_request).map((i) => ({
          number: i.number,
          title: i.title,
          labels: (i.labels || []).map((l) => l.name),
          url: i.html_url,
        }));
        console.log(JSON.stringify({ mode: 'github_live', repo, issues: list }, null, 2));
        return;
      } catch (err) {
        console.error(`[warn] 遠端讀取失敗 (${err.message})，降級讀取本地 seed`);
      }
    }
    const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
    console.log(JSON.stringify({ mode: 'local_fallback', issues: seed }, null, 2));
    return;
  }

  if (cmd === 'get') {
    const num = Number(rest[0]);
    if (!num) throw new Error('請指定工單編號，例如：node scripts/github-cli.js get 1');
    if (repo) {
      try {
        const issue = await api(repo, token, `/issues/${num}`);
        console.log(JSON.stringify({
          mode: 'github_live',
          repo,
          number: issue.number,
          title: issue.title,
          state: issue.state,
          labels: (issue.labels || []).map((l) => l.name),
          url: issue.html_url,
          body: issue.body,
        }, null, 2));
        return;
      } catch (err) {
        console.error(`[warn] 遠端讀取失敗 (${err.message})，降級讀取本地 seed`);
      }
    }
    const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
    const found = seed.find((i) => i.number === num);
    if (!found) throw new Error(`找不到工單 #${num}`);
    console.log(JSON.stringify({ mode: 'local_fallback', ...found }, null, 2));
    return;
  }

  if (cmd === 'comment') {
    const num = Number(rest[0]);
    const file = parseFlag(rest, '--file');
    const inlineBody = parseFlag(rest, '--body');
    const body = file ? fs.readFileSync(path.resolve(ROOT, file), 'utf8') : inlineBody;
    if (!num || !body) throw new Error('用法：node scripts/github-cli.js comment <num> --file <path> 或 --body <text>');
    if (!repo || !token) throw new Error('回填評論需要 GITHUB_REPO 與 GITHUB_TOKEN 環境變數');
    const res = await api(repo, token, `/issues/${num}/comments`, 'POST', { body });
    console.log(JSON.stringify({ ok: true, comment_url: res.html_url, reminder: '已回填工單評論，保留人工審批不自動關單' }, null, 2));
    return;
  }

  if (cmd === 'pr') {
    const title = parseFlag(rest, '--title');
    const head = parseFlag(rest, '--head');
    const base = parseFlag(rest, '--base') || 'main';
    const bodyFile = parseFlag(rest, '--body-file');
    const body = bodyFile ? fs.readFileSync(path.resolve(ROOT, bodyFile), 'utf8') : parseFlag(rest, '--body');
    if (!title || !head) throw new Error('用法：node scripts/github-cli.js pr --title <title> --head <branch> [--body-file <path>]');
    if (!repo || !token) throw new Error('建立 PR 需要 GITHUB_REPO 與 GITHUB_TOKEN 環境變數');
    const res = await api(repo, token, '/pulls', 'POST', { title, head, base, body });
    console.log(JSON.stringify({ ok: true, pr_number: res.number, pr_url: res.html_url, reminder: 'PR 已建立，保留人工審批合併' }, null, 2));
    return;
  }

  console.log('用法: node scripts/github-cli.js <list|get <n>|comment <n> --file <p>|pr --title <t> --head <b>>');
}

main().catch((err) => {
  console.error(`[github-cli] ${err.message}`);
  process.exit(1);
});
