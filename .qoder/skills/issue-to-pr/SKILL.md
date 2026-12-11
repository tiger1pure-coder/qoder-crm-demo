---
name: issue-to-pr
description: 從 GitHub 工單出發跑完 ApexCRM 的 Agentic DevOps 研發閉環：讀工單 → 規劃 → 開分支 → 開發與補測試 → 紅框視覺證據 → Commit/Push/PR → 回填工單（保留人工審批）。
---

# ApexCRM 工單到 PR 研發閉環（Track A 標準 Skill）

當使用者提供工單編號（例如 `#1`、`#2`、`REQ-001`、`BUG-002`）時，嚴格按以下 7 步執行：

## Step 1｜讀取工單與驗收標準（禁止人工複製貼上）
- 優先呼叫 GitHub MCP 工具 `get_issue`（或執行 `node scripts/github-cli.js get <number>` / `gh issue view <number>`）取得工單標題、描述與每條驗收標準（AC）。
- 逐條列出 AC 與預計修改檔案清單，簡短說明計畫後再開始改碼。

## Step 2｜建立規範工作分支
- 檢查 `git status` 乾淨，從 `main` 切出新分支：
  - 功能需求：`feat/issue-<number>-<short-slug>`
  - 缺陷修復：`fix/issue-<number>-<short-slug>`

## Step 3｜實作與補齊自動化測試
- 維持零第三方運行依賴，遵守 `AGENTS.md`。
- 功能與修復必須同時補上對應單元／API 測試（正例＋權限或邊界反例）。
- 絕不修改 `evidence/before/` 凍結基線。

## Step 4｜執行全量回歸與視覺驗收
- 執行 `npm test`（單元與 API 測試全綠）
- 執行 `npm run test:hooks`（安全 Hooks 自檢全綠）
- 執行 `npm run test:ui`（檢查 375px 手機版與 1280px 桌面版無水平溢出）
- 執行 `npm run evidence:after`（產出紅框標註 Before/After 對比截圖與 `evidence/acceptance_summary.md`）

## Step 5｜唯讀審查（可選呼叫 `/reviewer`）
- 檢查變更無多餘檔案、無硬編碼機密、所有 AC 均有測試與證據對應。

## Step 6｜Git 提交、推送與開 PR
- Commit 訊息必須關聯工單，例如：`feat(#1): add role-gated CSV export` 或 `fix(#2): fix mobile 375px horizontal overflow`。
- 推送分支到遠端，透過 MCP `create_pull_request`（或 `node scripts/github-cli.js pr`）建立 PR，PR 內文附上驗收標準勾選表、測試輸出與 Before/After 截圖路徑。

## Step 7｜自動回填工單並停止等待人工審批
- 透過 MCP `comment_issue`（或 `node scripts/github-cli.js comment <number>`）將 Commit SHA、PR 連結、測試摘要與驗收證據回填到該工單。
- **硬性邊界**：到此停止，**禁止自動合併 PR，禁止自動關閉工單**，明確請人工審批確認。
