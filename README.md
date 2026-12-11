# ApexCRM v1.0｜Qoder TTT Track A 合作講師實戰示範庫

本專案為 **Qoder TTT V1.0｜Track A（AI Coding & Agentic DevOps）** 1:1 對齊官方實踐案例的**既有客戶管理系統**示範代碼庫：

> 「從既有客戶管理系統的需求工單開始，使用 Qoder 新增 CSV 導出及修復手機端 UI 溢出，提交 Git 與測試、截圖證據。」

## 1. 專案特色（零第三方運行依賴，開箱即可在 Qoder 復現）
- **既有系統基線（v1.0）**：完整可執行的 B2B 客戶管理 Web 應用（[src/server.js](src/server.js) ＋ [public/index.html](public/index.html)），含客戶搜尋、狀態／等級篩選、詳情檢視、角色切換（`admin` / `sales` / `viewer`）與 8 條既有全綠單元／API 測試。
- **預埋雙工單（GitHub Issues）**：
  - `#1` **`[REQ-001]`**：新增客戶列表 CSV 導出功能（含角色權限控制、UTF-8 BOM、RFC 4180 逗號轉義）。
  - `#2` **`[BUG-002]`**：修復手機端 `375px` 客戶列表與工具列水平溢出缺陷。
- **Qoder 完整工程套件**：
  - [AGENTS.md](AGENTS.md)：團隊規則、分支／Commit 關聯工單格式、安全與人工審批紅線。
  - [.qoder/hooks/](.qoder/hooks/)：安全紅線攔截（禁 `rm -rf`、禁 `--force`、禁自動 merge/close、禁讀 `.env`）、基線檔案保護、寫入稽核日誌與 Stop 品質門禁。
  - [.qoder/agents/reviewer.md](.qoder/agents/reviewer.md)：唯讀靜態審查員。
  - [.qoder/skills/](.qoder/skills/)：可重用 `/issue-to-pr` 與 `/visual-verify` Skills。
  - [.qoder/mcp/github-issues-mcp.js](.qoder/mcp/github-issues-mcp.js) ＋ [scripts/github-cli.js](scripts/github-cli.js)：零依賴 GitHub REST API 工單與 PR 橋接器（支援 MCP 與 CLI 雙入口）。
- **自動化視覺紅框對比**：[scripts/capture-evidence.js](scripts/capture-evidence.js) ＋ [scripts/annotate_evidence.py](scripts/annotate_evidence.py) 直接驅動本機 Edge / Chrome 擷取 `1280x800` 與 `375x812` 截圖、繪製紅框標註並合成 Before / After 並排對比圖。
- **CI/CD 與測試環境部署**：[.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml) 自動執行單元測試、Hooks 檢查、無頭瀏覽器 UI 佈局檢測並部署至 GitHub Pages 測試環境。

## 2. 快速驗證（本機與 Qoder 終端皆適用）

```bash
npm test                     # 既有單元與 API 測試（8/8 PASS）
npm run test:hooks           # Qoder 安全與審批紅線 Hooks 自檢（12/12 PASS）
node scripts/check-ui.js --baseline   # 驗證 BUG-002 在 375px 穩定復現
npm start                    # 啟動本機服務 http://127.0.0.1:3456
```

## 3. 現場演示完整步驟
請直接開啟 [DEMO_RUNBOOK.md](DEMO_RUNBOOK.md)，內含 Qoder IDE MCP 設定、課堂逐段操作指令、Prompt 範本與 3 套 Live Challenge 應變劇本。
