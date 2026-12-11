'use strict';

/**
 * 既有客戶資料集（模擬 B2B SaaS 客戶，含中文與逗號備註，方便驗證 CSV 轉義與 UTF-8 BOM）
 * 同時相容瀏覽器 (window.CRM_SEED_CUSTOMERS) 與 Node.js (module.exports)
 */
const CRM_SEED_CUSTOMERS = [
  {
    id: 'CUS-1001',
    company: '星雲智造科技有限公司',
    contact: '陳志明',
    email: 'zm.chen@nebula-mfg.example',
    phone: '0912-345-601',
    tier: 'VIP',
    status: '活躍',
    owner: '林佩珊',
    annualValue: 480000,
    lastContact: '2026-12-08',
    notes: '年度續約已確認，Q1 預計擴充 30 個研發席位'
  },
  {
    id: 'CUS-1002',
    company: '海港物流股份有限公司',
    contact: '王雅婷',
    email: 'yt.wang@harbor-logi.example',
    phone: '0928-112-802',
    tier: '企業',
    status: '跟進中',
    owner: '張家豪',
    annualValue: 260000,
    lastContact: '2026-12-06',
    notes: '需提供資安合規白皮書，含權限控管說明'
  },
  {
    id: 'CUS-1003',
    company: '晨光醫療資訊中心',
    contact: '李建宏',
    email: 'jh.lee@dawnmed.example',
    phone: '0933-901-403',
    tier: 'VIP',
    status: '活躍',
    owner: '林佩珊',
    annualValue: 620000,
    lastContact: '2026-12-10',
    notes: '已完成私有化評估，高度關注稽核日誌'
  },
  {
    id: 'CUS-1004',
    company: '極光電商零售集團',
    contact: '黃思穎',
    email: 'sy.huang@aurora-ec.example',
    phone: '0919-667-204',
    tier: '企業',
    status: '活躍',
    owner: '周子軒',
    annualValue: 310000,
    lastContact: '2026-12-05',
    notes: '雙 12 活動期間流量倍增，客服自動化滿意度高'
  },
  {
    id: 'CUS-1005',
    company: '青松教育科技',
    contact: '吳宗翰',
    email: 'zh.wu@pine-edu.example',
    phone: '0955-223-905',
    tier: '標準',
    status: '跟進中',
    owner: '張家豪',
    annualValue: 95000,
    lastContact: '2026-12-02',
    notes: '預算審批中，預計下週五回覆'
  },
  {
    id: 'CUS-1006',
    company: '宏達精密儀器廠',
    contact: '鄭文傑',
    email: 'wj.cheng@honprecision.example',
    phone: '0910-884-106',
    tier: '企業',
    status: '已流失',
    owner: '周子軒',
    annualValue: 180000,
    lastContact: '2026-10-18',
    notes: '去年改用內部自研工具，建議半年後回訪'
  },
  {
    id: 'CUS-1007',
    company: '藍海金融科技顧問',
    contact: '許舒涵',
    email: 'sh.hsu@blueocean-fin.example',
    phone: '0972-441-707',
    tier: 'VIP',
    status: '活躍',
    owner: '林佩珊',
    annualValue: 540000,
    lastContact: '2026-12-09',
    notes: '要求每週導出「高價值客戶清單, 含狀態」供週會檢視'
  },
  {
    id: 'CUS-1008',
    company: '綠能智慧建築工程',
    contact: '蔡承恩',
    email: 'ce.tsai@greenbuild.example',
    phone: '0963-518-308',
    tier: '標準',
    status: '活躍',
    owner: '張家豪',
    annualValue: 120000,
    lastContact: '2026-12-01',
    notes: '導入順利，團隊 12 人穩定使用'
  },
  {
    id: 'CUS-1009',
    company: '飛躍互動遊戲工作室',
    contact: '劉品妤',
    email: 'py.liu@leapgames.example',
    phone: '0988-732-509',
    tier: '標準',
    status: '跟進中',
    owner: '周子軒',
    annualValue: 88000,
    lastContact: '2026-12-07',
    notes: '測試中，關注 CI/CD 整合效率'
  },
  {
    id: 'CUS-1010',
    company: '鼎盛供應鏈管理',
    contact: '楊博宇',
    email: 'by.yang@dingsheng-scm.example',
    phone: '0921-309-610',
    tier: '企業',
    status: '活躍',
    owner: '林佩珊',
    annualValue: 350000,
    lastContact: '2026-12-04',
    notes: '多部門協作需求明確，已安排二次培訓'
  }
];

if (typeof window !== 'undefined') {
  window.CRM_SEED_CUSTOMERS = CRM_SEED_CUSTOMERS;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CRM_SEED_CUSTOMERS };
}
