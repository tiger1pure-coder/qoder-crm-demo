#!/usr/bin/env node
'use strict';

/**
 * 自動化截圖與前後對比證據產生器
 * 用法：
 *   node scripts/capture-evidence.js before   # 擷取既有 v1.0 凍結基線（evidence/before/）
 *   node scripts/capture-evidence.js after    # 擷取修復後畫面並產出紅框 Before/After 對比圖與驗收報告
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createAppServer } = require('../src/server');
const { withHeadlessPage, inspectViewport } = require('./cdp-helper');

const ROOT = path.resolve(__dirname, '..');

async function main() {
  const phase = (process.argv[2] || 'after').toLowerCase();
  if (!['before', 'after'].includes(phase)) {
    throw new Error('請指定階段：before 或 after');
  }

  const outDir = path.join(ROOT, 'evidence', phase);
  fs.mkdirSync(outDir, { recursive: true });

  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;

  let metrics;
  try {
    metrics = await withHeadlessPage(async (client) => {
      const desktop = await inspectViewport(client, url, {
        width: 1280,
        height: 800,
        screenshotPath: path.join(outDir, 'desktop.png'),
      });
      const mobile = await inspectViewport(client, url, {
        width: 375,
        height: 812,
        screenshotPath: path.join(outDir, 'mobile.png'),
      });
      return { capturedAt: new Date().toISOString(), phase, desktop, mobile };
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  fs.writeFileSync(path.join(outDir, 'metrics.json'), `${JSON.stringify(metrics, null, 2)}\n`);
  console.log(`[evidence] Captured ${phase} screenshots & metrics -> evidence/${phase}/`);

  const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
  const py = spawnSync(pyCmd, [path.join(ROOT, 'scripts', 'annotate_evidence.py'), phase], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (py.stdout) process.stdout.write(py.stdout);
  if (py.stderr) process.stderr.write(py.stderr);
  if (py.status !== 0) {
    throw new Error(`annotate_evidence.py 執行失敗 (exit ${py.status})`);
  }
}

main().catch((err) => {
  console.error(`[evidence] ERROR: ${err.message}`);
  process.exit(1);
});
