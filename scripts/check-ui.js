#!/usr/bin/env node
'use strict';

/**
 * 自動化 UI 佈局與功能檢測腳本（零外部依賴，透過本機 Edge/Chrome CDP 驗證）
 * 用法：
 *   node scripts/check-ui.js             # 預設嚴格檢查（手機 375px 無水平溢出）
 *   node scripts/check-ui.js --baseline  # 基線診斷模式（僅輸出指標，不因已知 BUG-002 失敗）
 */

const { createAppServer } = require('../src/server');
const { withHeadlessPage, inspectViewport } = require('./cdp-helper');

async function main() {
  const baselineMode = process.argv.includes('--baseline');
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;

  try {
    const metrics = await withHeadlessPage(async (client) => {
      const desktop = await inspectViewport(client, url, { width: 1280, height: 800 });
      const mobile = await inspectViewport(client, url, { width: 375, height: 812 });
      return { desktop, mobile };
    });

    console.log(JSON.stringify(metrics, null, 2));

    if (metrics.desktop.customerRows < 10) {
      throw new Error(`桌面端客戶列渲染不足：預期 >=10，實測 ${metrics.desktop.customerRows}`);
    }
    if (metrics.desktop.hasHorizontalOverflow) {
      throw new Error(`桌面端不應水平溢出：scrollWidth=${metrics.desktop.scrollWidth}, clientWidth=${metrics.desktop.clientWidth}`);
    }

    if (!baselineMode && metrics.mobile.hasHorizontalOverflow) {
      throw new Error(
        `[BUG-002 未修復] 手機端 375px 存在水平溢出：scrollWidth=${metrics.mobile.scrollWidth}px > clientWidth=${metrics.mobile.clientWidth}px (超出 ${metrics.mobile.overflowPx}px)`
      );
    }

    console.log(
      baselineMode
        ? `[check-ui] 基線紀錄完成（手機端溢出 ${metrics.mobile.overflowPx}px，符合 BUG-002 復現條件）`
        : '[check-ui] 桌面與手機端（375px）佈局檢查全數通過！'
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error(`[check-ui] FAIL: ${err.message}`);
  process.exit(1);
});
