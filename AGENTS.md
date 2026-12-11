# ApexCRM 團隊工程與 Agent 協作規範（AGENTS.md）

本專案為 **Qoder TTT Track A（AI Coding & Agentic DevOps）** 標準既有代碼庫（Node.js 20+ 零第三方運行依賴，前端可直接部署至 GitHub Pages）。

## 1. 常用驗證指令
- 啟動服務：`npm start`（預設 `http://127.0.0.1:3456`）
- 單元與 API 測試：`npm test`
- 安全 Hooks 自檢：`npm run test:hooks`
- 無頭瀏覽器 UI 佈局檢測：`npm run test:ui`
- 產出修復後紅框前後對比證據：`npm run evidence:after`
- 靜態預覽構建：`npm run build`
- GitHub 工單與 PR 工具：`node scripts/github-cli.js <list|get|comment|pr>`

## 2. 標準研發閉環（從工單到回填）
1. **讀取工單**：必須透過 GitHub MCP（`get_issue` / `list_issues`）、`gh` CLI 或 `node scripts/github-cli.js get <id>` 讀取真實工單與驗收標準（AC），**嚴禁人工複製貼上**。
2. **先出計畫再改碼**：先逐條複述 AC 與影響檔案，確認後再開分支（`feat/issue-<id>-<slug>` 或 `fix/issue-<id>-<slug>`）。
3. **實作與測試**：所有邏輯先補齊單元／API／UI 回歸測試；**禁止修改既有凍結基線 `evidence/before/` 或 `test/acceptance/`**。
4. **視覺與自動化驗收**：修改 UI 後必須執行 `npm run test:ui` 與 `npm run evidence:after`，產出紅框標註的前後對比圖與 `evidence/acceptance_summary.md`。
5. **Git 與 PR**：Commit 訊息必須關聯工單（例如 `feat(#1): add role-gated CSV export`、`fix(#2): prevent mobile 375px horizontal overflow`），推送分支後開啟 PR。
6. **回填工單並等待人工審批**：透過 MCP / CLI 將 Commit SHA、測試結果、CI 狀態與 Before/After 證據回填到對應工單評論。

## 3. 安全與人工審批紅線（不可違反）
- **保留人工審批**：Agent **禁止**自動合併 PR（`gh pr merge`）、自動關閉工單（`gh issue close`）或直接推送到 `main`。
- **禁止危險指令**：嚴禁 `rm -rf`、`git push --force`、`git reset --hard`。
- **機密最小權限**：禁止讀取或印出 `.env`、`*.pem`、`*.key`、`secrets/`；Token 僅透過環境變數注入。
- **零外部破壞性依賴**：保持 Node.js 20+ 標準庫運行，確保跨平台（Windows Qoder IDE 與 Linux GitHub Actions）100% 可重現。
