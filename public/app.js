'use strict';

(function initCrmApp() {
  const state = {
    role: 'admin',
    q: '',
    status: '全部',
    tier: '全部',
    customers: [],
  };

  const els = {
    roleSelect: document.getElementById('role-select'),
    rolePill: document.getElementById('role-pill'),
    searchInput: document.getElementById('search-input'),
    statusFilter: document.getElementById('status-filter'),
    tierFilter: document.getElementById('tier-filter'),
    resetBtn: document.getElementById('reset-btn'),
    tbody: document.getElementById('customer-tbody'),
    kpiTotal: document.getElementById('kpi-total'),
    kpiActive: document.getElementById('kpi-active'),
    kpiVip: document.getElementById('kpi-vip'),
    kpiValue: document.getElementById('kpi-value'),
    statusBanner: document.getElementById('status-banner'),
    modal: document.getElementById('detail-modal'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    modalClose: document.getElementById('modal-close'),
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMoney(num) {
    return Number(num || 0).toLocaleString('zh-TW');
  }

  function filterLocal(list) {
    const q = state.q.trim().toLowerCase();
    return list.filter((c) => {
      if (state.status !== '全部' && c.status !== state.status) return false;
      if (state.tier !== '全部' && c.tier !== state.tier) return false;
      if (q) {
        const hay = `${c.id} ${c.company} ${c.contact} ${c.email} ${c.owner} ${c.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function computeStats(list) {
    return {
      total: list.length,
      active: list.filter((c) => c.status === '活躍').length,
      vip: list.filter((c) => c.tier === 'VIP').length,
      totalAnnualValue: list.reduce((s, c) => s + Number(c.annualValue || 0), 0),
    };
  }

  async function loadCustomers() {
    const params = new URLSearchParams();
    if (state.q.trim()) params.set('q', state.q.trim());
    if (state.status !== '全部') params.set('status', state.status);
    if (state.tier !== '全部') params.set('tier', state.tier);

    try {
      const res = await fetch(`/api/customers?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.customers = data.items || [];
      render(data.stats || computeStats(state.customers));
    } catch {
      // GitHub Pages 靜態託管自動降級到本地種子資料，確保預覽環境完全可互動
      const fallback = filterLocal(window.CRM_SEED_CUSTOMERS || []);
      state.customers = fallback;
      render(computeStats(fallback));
    }
  }

  function statusClass(status) {
    if (status === '活躍') return 'status-active';
    if (status === '跟進中') return 'status-follow';
    return 'status-churned';
  }

  function tierClass(tier) {
    if (tier === 'VIP') return 'tier-vip';
    if (tier === '企業') return 'tier-ent';
    return 'tier-std';
  }

  function render(stats) {
    els.kpiTotal.textContent = String(stats.total);
    els.kpiActive.textContent = String(stats.active);
    els.kpiVip.textContent = String(stats.vip);
    els.kpiValue.textContent = formatMoney(stats.totalAnnualValue);

    if (state.customers.length === 0) {
      els.tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:#64748b;padding:28px;">找不到符合條件的客戶資料</td></tr>';
      return;
    }

    els.tbody.innerHTML = state.customers
      .map((c) => `
        <tr data-customer-id="${escapeHtml(c.id)}">
          <td><strong>${escapeHtml(c.id)}</strong></td>
          <td>${escapeHtml(c.company)}</td>
          <td>${escapeHtml(c.contact)}</td>
          <td><span class="badge ${tierClass(c.tier)}">${escapeHtml(c.tier)}</span></td>
          <td><span class="badge ${statusClass(c.status)}">${escapeHtml(c.status)}</span></td>
          <td>${escapeHtml(c.owner)}</td>
          <td class="num">NT$ ${formatMoney(c.annualValue)}</td>
          <td>${escapeHtml(c.lastContact)}</td>
          <td><button type="button" class="btn btn-secondary btn-detail" data-id="${escapeHtml(c.id)}">檢視詳情</button></td>
        </tr>
      `)
      .join('');
  }

  function openDetail(id) {
    const c = state.customers.find((item) => item.id === id);
    if (!c) return;
    els.modalTitle.textContent = `${c.company} (${c.id})`;
    els.modalBody.innerHTML = `
      <dl>
        <dt>聯絡人</dt><dd>${escapeHtml(c.contact)}</dd>
        <dt>Email</dt><dd>${escapeHtml(c.email)}</dd>
        <dt>電話</dt><dd>${escapeHtml(c.phone)}</dd>
        <dt>客戶等級</dt><dd>${escapeHtml(c.tier)}</dd>
        <dt>狀態</dt><dd>${escapeHtml(c.status)}</dd>
        <dt>負責業務</dt><dd>${escapeHtml(c.owner)}</dd>
        <dt>年合約額</dt><dd>NT$ ${formatMoney(c.annualValue)}</dd>
        <dt>最後聯繫</dt><dd>${escapeHtml(c.lastContact)}</dd>
        <dt>備註</dt><dd>${escapeHtml(c.notes)}</dd>
      </dl>
    `;
    els.modal.hidden = false;
  }

  function updateRolePill() {
    const labelMap = { admin: 'Admin', sales: 'Sales', viewer: 'Viewer' };
    els.rolePill.textContent = labelMap[state.role] || state.role;
    els.rolePill.className = `role-pill role-${state.role}`;
  }

  els.roleSelect.addEventListener('change', (e) => {
    state.role = e.target.value;
    updateRolePill();
  });

  els.searchInput.addEventListener('input', (e) => {
    state.q = e.target.value;
    loadCustomers();
  });

  els.statusFilter.addEventListener('change', (e) => {
    state.status = e.target.value;
    loadCustomers();
  });

  els.tierFilter.addEventListener('change', (e) => {
    state.tier = e.target.value;
    loadCustomers();
  });

  els.resetBtn.addEventListener('click', () => {
    state.q = '';
    state.status = '全部';
    state.tier = '全部';
    els.searchInput.value = '';
    els.statusFilter.value = '全部';
    els.tierFilter.value = '全部';
    loadCustomers();
  });

  els.tbody.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-detail');
    if (btn) openDetail(btn.dataset.id);
  });

  els.modalClose.addEventListener('click', () => {
    els.modal.hidden = true;
  });

  els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) els.modal.hidden = true;
  });

  updateRolePill();
  loadCustomers();
})();
