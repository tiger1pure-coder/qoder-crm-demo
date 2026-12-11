'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const {
  cloneCustomers,
  filterCustomers,
  getCustomerById,
  computeStats,
} = require('./crm-core');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function serveStatic(res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const resolved = path.resolve(PUBLIC_DIR, `.${safePath}`);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'FORBIDDEN_PATH' });
    return;
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    sendJson(res, 404, { error: 'NOT_FOUND' });
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(resolved).pipe(res);
}

function createAppServer(seedCustomers = cloneCustomers()) {
  const customers = cloneCustomers(seedCustomers);

  return http.createServer((req, res) => {
    const method = req.method || 'GET';
    const parsed = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = parsed.pathname;

    if (method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, { status: 'ok', service: 'apex-crm', version: '1.0.0' });
      return;
    }

    if (method === 'GET' && pathname === '/api/customers') {
      const filtered = filterCustomers(customers, {
        q: parsed.searchParams.get('q') || '',
        status: parsed.searchParams.get('status') || '',
        tier: parsed.searchParams.get('tier') || '',
      });
      sendJson(res, 200, {
        items: filtered,
        total: filtered.length,
        stats: computeStats(filtered),
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/stats') {
      sendJson(res, 200, computeStats(customers));
      return;
    }

    if (method === 'GET' && /^\/api\/customers\/[^/]+$/.test(pathname)) {
      const id = decodeURIComponent(pathname.split('/').pop());
      const item = getCustomerById(customers, id);
      if (!item) {
        sendJson(res, 404, { error: 'CUSTOMER_NOT_FOUND', id });
        return;
      }
      sendJson(res, 200, item);
      return;
    }

    if (method === 'GET') {
      serveStatic(res, pathname);
      return;
    }

    sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3456);
  const server = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`[ApexCRM] v1.0.0 running at http://127.0.0.1:${port}`);
  });
}

module.exports = { createAppServer };
