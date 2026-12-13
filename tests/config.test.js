'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { backendConfig, frontendConfig, renderFrontendConfig } = require('../config');

test('Backend: environment variables control port, host, account file and cookies', () => {
  const cfg = backendConfig({ NODE_ENV: 'test', PORT: '4321', HOST: '0.0.0.0', ACCOUNTS_FILE: 'data/test.json', FORCE_SECURE_COOKIES: 'true' });
  assert.equal(cfg.environment, 'test');
  assert.equal(cfg.port, 4321);
  assert.equal(cfg.host, '0.0.0.0');
  assert.equal(cfg.accountsFile, path.resolve(__dirname, '../data/test.json'));
  assert.equal(cfg.secureCookies, true);
  assert.throws(() => backendConfig({ PORT: 'invalid' }), /PORT/);
});

test('Frontend: build modes are explicit and public configuration excludes secrets', () => {
  const env = { LIBRA_FRONTEND_ENV: 'test', LIBRA_FRONTEND_MODE: 'api', ACCOUNTS_FILE: '/private/accounts.json', SECRET: 'do-not-expose' };
  assert.deepEqual(frontendConfig(env), { environment: 'test', dataMode: 'api' });
  assert.deepEqual(frontendConfig({}), { environment: 'production', dataMode: 'demo' });
  assert.deepEqual(frontendConfig({ LIBRA_FRONTEND_MODE: 'demo' }, 'server'), { environment: 'development', dataMode: 'api' });
  assert.doesNotMatch(renderFrontendConfig(frontendConfig(env)), /private|SECRET|do-not-expose/);
  assert.throws(() => frontendConfig({ LIBRA_FRONTEND_MODE: 'bad' }), /LIBRA_FRONTEND_MODE/);
});

const adapter = fs.readFileSync(path.join(__dirname, '../public/demo-api.js'), 'utf8');
function loadAdapter(mode, fetchImpl) {
  const storage = new Map();
  const window = { LIBRA_CONFIG: { environment: 'test', dataMode: mode }, fetch: fetchImpl };
  const document = { documentElement: { dataset: {} }, querySelector: () => null };
  vm.runInNewContext(adapter, { window, document, URL, Response, location: { origin: 'http://localhost' }, localStorage: { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v) } });
  return { window, document, storage };
}

test('Frontend demo: local data CRUD without network or real login', async () => {
  const { window, document, storage } = loadAdapter('demo', () => { throw new Error('No network allowed'); });
  assert.equal(document.documentElement.dataset.dataMode, 'demo');
  let response = await window.libraFetch('/api/books');
  assert.equal(response.status, 200);
  const initial = (await response.json()).data.length;
  response = await window.libraFetch('/api/books', { method: 'POST', body: JSON.stringify({ title: 'Buku Uji Konfigurasi', author: 'Tim QA', category: 'Teknologi', isbn: '9781234567897', publisher: 'QA', shelf: 'R-05', stock: 3, year: 2025 }) });
  assert.equal(response.status, 201);
  const book = (await response.json()).data;
  assert.equal((await (await window.libraFetch('/api/books')).json()).data.length, initial + 1);
  assert.equal((await window.libraFetch('/api/books/' + book.id, { method: 'DELETE' })).status, 200);
  assert.ok(storage.has('libra12-db'));
  assert.equal((await window.libraFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ password: 'example-only' }) })).status, 200);
  assert.doesNotMatch(JSON.stringify([...storage]), /example-only/);
});

test('Frontend API mode: uses real fetch and never silently falls back to demo', async () => {
  let called = '';
  const { window, document } = loadAdapter('api', async url => { called = url; throw new Error('API unavailable'); });
  assert.equal(document.documentElement.dataset.dataMode, 'api');
  await assert.rejects(window.libraFetch('/api/books'), /API unavailable/);
  assert.equal(called, '/api/books');
});
