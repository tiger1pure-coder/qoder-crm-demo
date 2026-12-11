---
name: visual-verify
description: 為 ApexCRM 執行自動化桌面與手機端（375px）無頭瀏覽器截圖、溢出指標檢測、紅框標註與 Before/After 並排對比圖產出。
---

# ApexCRM UI 視覺紅框驗收 Skill

當前端畫面、響應式佈局或工具列按鈕發生變更時，執行本 Skill 產出可稽核的視覺證據：

1. 執行 `npm run test:ui`，確認：
   - 桌面版（`1280x800`）正常渲染且無水平溢出
   - 手機版（`375x812`）`scrollWidth <= clientWidth` 且操作按鈕不被裁切
2. 執行 `npm run evidence:after`，自動完成：
   - 啟動本機 ApexCRM 服務並以無頭瀏覽器擷取 `evidence/after/desktop.png` 與 `evidence/after/mobile.png`
   - 呼叫 `scripts/annotate_evidence.py`（Pillow）針對變更重點與修復區域繪製 **紅框標註**
   - 與凍結基線 `evidence/before/` 合成並排對比圖：
     - `evidence/comparison_mobile_bug002.png`
     - `evidence/comparison_desktop_req001.png`
   - 生成 `evidence/acceptance_summary.md`（含前後指標數值、文字說明與測試狀態）
3. 核對產出檔案存在且指標正確後，將摘要內容回填至 PR 描述與 GitHub Issue 評論。
