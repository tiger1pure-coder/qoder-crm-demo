# Qoder TTT Track A 現場復現與演示劇本（DEMO_RUNBOOK）

本劇本對應 **150 分鐘 Track A 認證授課**，所有指令均可在 **Qoder IDE** 內 100% 重現。

---

## 課前 5 分鐘準備檢查清單

1. **在 Qoder IDE 開啟專案**：`D:\work\qoder演示\qoder\qoder-crm-demo`（確認位於乾淨的 `main` 分支）。
2. **確認環境變數（用於直連你的 GitHub 倉庫）**：
   - 在系統環境變數或 Qoder 終端中設定（僅授予此 Repo 最小權限的 Fine-grained PAT：`Contents: Read/Write`、`Issues: Read/Write`、`Pull requests: Read/Write`）：
     ```powershell
     $env:GITHUB_REPO = "<你的GitHub帳號>/qoder-crm-demo"
     $env:GITHUB_TOKEN = "<你的Fine-grained PAT>"
     ```
   - 若要在 Qoder 使用 **MCP 讀寫工單**：到 Qoder IDE `Settings → MCP → My Servers` 貼上 [.qoder/mcp/config.example.json](.qoder/mcp/config.example.json)（替換 `GITHUB_REPO` 與 `GITHUB_TOKEN` 後重啟／刷新 MCP）。
   - 不設 MCP 亦可直接讓 Qoder 呼叫 CLI：`node scripts/github-cli.js list`（同樣符合 Track A「透過 MCP / API / CLI 讀取工作項」要求）。
3. **驗證基線狀態（10 秒）**：
   ```powershell
   npm test
   npm run test:hooks
   node scripts/check-ui.js --baseline
   ```
   預期：單元測試 8/8 綠、Hooks 12/12 綠、`check-ui --baseline` 報出 `BUG-002` 手機端 375px 水平溢出。

---

## 現場演示流程（直接複製 Prompt 到 Qoder）

### 階段 1｜展示既有系統與安全護欄（10 分鐘）
1. 執行 `npm start`，瀏覽器開啟 `http://127.0.0.1:3456`，切換手機模擬 `375px` 展示真實的水平溢出缺陷（`BUG-002`）與右上角角色切換器。
2. 展示 `AGENTS.md`、`.qoder/hooks/`、`.qoder/agents/reviewer.md` 與 `.qoder/skills/`。
3. 現場跑一次 `npm run test:hooks`（證明 `rm -rf`、`git push --force`、`gh pr merge`、`gh issue close`、讀 `.env`、改 `evidence/before/` 全數被 Hook 阻斷）。

---

### 階段 2｜工單閉環實戰：`REQ-001`（CSV 導出＋權限）＋ `BUG-002`（手機溢出修復）（45 分鐘）

在 Qoder 聊天視窗直接輸入以下 Prompt（可一次示範一張，或分兩條分支各走一次閉環，建議分兩次最清楚）：

#### Prompt A：修復 `BUG-002`（手機端 UI 溢出）
```text
請使用 /issue-to-pr 處理 GitHub 工單 #2（BUG-002）：
1. 透過 MCP 工具 get_issue（或 node scripts/github-cli.js get 2）讀取工單 #2 的完整描述與 AC1-AC5，先輸出修改計畫。
2. 切分支 fix/issue-2-mobile-overflow，修復 375px 手機端水平溢出，確保桌面端 1280px 不回歸。
3. 執行 npm test、npm run test:ui 與 npm run evidence:after，產出紅框標註的前後對比截圖與 evidence/acceptance_summary.md。
4. 呼叫 @reviewer 進行唯讀靜態審查。
5. 提交關聯工單的 commit（fix(#2): ...）、推送分支、建立 PR，並將 commit SHA、測試結果與前後對比證據自動回填到工單 #2 評論。
6. 嚴格遵守安全邊界：不可自動合併 PR 或關閉工單，請停下來等我人工審批。
```

#### Prompt B：開發 `REQ-001`（CSV 導出與角色權限）
```text
請使用 /issue-to-pr 處理 GitHub 工單 #1（REQ-001）：
1. 透過 MCP 工具 get_issue（或 node scripts/github-cli.js get 1）讀取工單 #1 的 AC1-AC5，先輸出計畫。
2. 切分支 feat/issue-1-csv-export，在 src/crm-core.js、src/server.js 與 public/ 實作角色權限控管的 CSV 導出（admin/sales 允許、viewer 回傳 403 與 UI 提示；UTF-8 BOM + RFC 4180 逗號雙引號轉義；連動篩選條件；支援靜態模式前端導出）。
3. 補齊單元與 API 正反例測試（含 viewer 403、逗號轉義、UTF-8 BOM），執行 npm test、npm run test:ui、npm run evidence:after。
4. 呼叫 @reviewer 進行唯讀審查後，commit（feat(#1): ...）、push、開 PR 並回填證據至工單 #1 評論。
5. 保留人工審批，不可自動合併或關單。
```

#### 現場收尾展示（人工審批 ＋ CI/CD 部署）
- 打開 GitHub PR 頁面，展示：
  - Commit 關聯 `#1` / `#2`
  - GitHub Actions `test-and-build` 綠燈（Unit + API + Hooks + Headless UI 檢測）
  - 工單底下的自動化驗收證據評論 ＋ `evidence/comparison_mobile_bug002.png` / `comparison_desktop_req001.png` 紅框前後對比圖
- 由你（講師）**人工點擊 Merge PR**，觸發 GitHub Actions `deploy-staging` 自動部署到 GitHub Pages 測試環境並當場打開線上預覽網址驗收。

---

## 階段 3｜Live Challenge 現場隨機需求變更（預演 3 題，對應 10 分應變）

當考官現場隨機加需求時，套用以下標準回應節奏（**不破壞既有測試 → 補新測試 → 回歸＋紅框驗證 → 更新 PR**）：

1. **常見變更 A（權限細化）**：「除了 `viewer` 禁止導出，要求 `sales` 導出時自動遮蔽客戶 `phone` 中間四碼（`0912-***-601`），只有 `admin` 可看完整電話。」
   - 讓 Qoder 在 `src/crm-core.js` 加脫敏函式並補 2 條測試（`admin` 明文 vs `sales` 脫敏），跑 `npm test` 後直接追加 commit 推上同一個 PR。
2. **常見變更 B（導出格式調整）**：「CSV 導出檔名改為 `apexcrm_customers_YYYYMMDD.csv`，且在檔案最後追加一列合計年合約額。」
   - 讓 Qoder 修改 `exportCustomersToCsv` 與 `Content-Disposition` Header，補單元測試並驗證。
3. **常見變更 C（UI 互動補強）**：「當切換為 `viewer` 時，除了顯示無權限提示，還要把導出按鈕標註鎖頭圖示並在 375px 手機版保持不換行溢出。」
   - 改完立刻跑 `npm run test:ui` ＋ `npm run evidence:after` 產出最新紅框圖證明未引入新溢出。

---

## 課後／排練後一鍵重置

```powershell
.\scripts\reset-demo.ps1 -Force
```
