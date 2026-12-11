'use strict';

const { CRM_SEED_CUSTOMERS } = require('../public/customers-data.js');

const VALID_ROLES = Object.freeze(['admin', 'sales', 'viewer']);
const VALID_STATUSES = Object.freeze(['活躍', '跟進中', '已流失']);
const VALID_TIERS = Object.freeze(['VIP', '企業', '標準']);

function cloneCustomers(list = CRM_SEED_CUSTOMERS) {
  return list.map((item) => ({ ...item }));
}

function filterCustomers(customers, filters = {}) {
  const query = String(filters.q || '').trim().toLowerCase();
  const status = String(filters.status || '').trim();
  const tier = String(filters.tier || '').trim();

  return customers.filter((c) => {
    if (status && status !== '全部' && c.status !== status) return false;
    if (tier && tier !== '全部' && c.tier !== tier) return false;
    if (query) {
      const haystack = `${c.id} ${c.company} ${c.contact} ${c.email} ${c.owner} ${c.notes}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function getCustomerById(customers, id) {
  const target = String(id || '').trim().toUpperCase();
  return customers.find((c) => c.id.toUpperCase() === target) || null;
}

function computeStats(customers) {
  const total = customers.length;
  const active = customers.filter((c) => c.status === '活躍').length;
  const vip = customers.filter((c) => c.tier === 'VIP').length;
  const totalAnnualValue = customers.reduce((sum, c) => sum + Number(c.annualValue || 0), 0);
  return { total, active, vip, totalAnnualValue };
}

function isValidRole(role) {
  return VALID_ROLES.includes(String(role || '').trim().toLowerCase());
}

module.exports = {
  VALID_ROLES,
  VALID_STATUSES,
  VALID_TIERS,
  cloneCustomers,
  filterCustomers,
  getCustomerById,
  computeStats,
  isValidRole,
};
