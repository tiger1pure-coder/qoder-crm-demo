'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  cloneCustomers,
  filterCustomers,
  getCustomerById,
  computeStats,
  isValidRole,
} = require('../src/crm-core');
const { createAppServer } = require('../src/server');

async function withServer(fn) {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('core: cloneCustomers returns all 10 seeded B2B customers without mutating source', () => {
  const list = cloneCustomers();
  assert.equal(list.length, 10);
  list[0].company = 'MUTATED';
  assert.notEqual(cloneCustomers()[0].company, 'MUTATED');
});

test('core: filterCustomers supports keyword, status, and tier filters', () => {
  const list = cloneCustomers();
  const vipActive = filterCustomers(list, { status: '活躍', tier: 'VIP' });
  assert.equal(vipActive.length, 3);
  const byQuery = filterCustomers(list, { q: '藍海' });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].id, 'CUS-1007');
});

test('core: getCustomerById matches case-insensitively and returns null when absent', () => {
  const list = cloneCustomers();
  assert.equal(getCustomerById(list, 'cus-1001').company, '星雲智造科技有限公司');
  assert.equal(getCustomerById(list, 'CUS-9999'), null);
});

test('core: computeStats aggregates total, active, VIP, and annualValue accurately', () => {
  const stats = computeStats(cloneCustomers());
  assert.deepEqual(stats, {
    total: 10,
    active: 6,
    vip: 3,
    totalAnnualValue: 3043000,
  });
});

test('core: isValidRole validates admin, sales, viewer only', () => {
  assert.equal(isValidRole('admin'), true);
  assert.equal(isValidRole('sales'), true);
  assert.equal(isValidRole('viewer'), true);
  assert.equal(isValidRole('superadmin'), false);
});

test('api: GET /api/health returns service status ok', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'apex-crm');
  });
});

test('api: GET /api/customers filters by query and tier', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/customers?tier=VIP&status=${encodeURIComponent('活躍')}`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.total, 3);
    assert.equal(body.stats.vip, 3);
  });
});

test('api: GET /api/customers/:id returns customer or 404', async () => {
  await withServer(async (baseUrl) => {
    const okRes = await fetch(`${baseUrl}/api/customers/CUS-1003`);
    assert.equal(okRes.status, 200);
    const item = await okRes.json();
    assert.equal(item.contact, '李建宏');

    const missRes = await fetch(`${baseUrl}/api/customers/CUS-0000`);
    assert.equal(missRes.status, 404);
  });
});
