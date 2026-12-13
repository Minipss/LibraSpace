'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');

async function randomPort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => { const port = s.address().port; s.close(() => resolve(port)); });
  });
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function startServer(port, file) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, NODE_ENV: 'test', PORT: String(port), HOST: '127.0.0.1', ACCOUNTS_FILE: file, FORCE_SECURE_COOKIES: 'false' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', d => { output += d.toString(); });
  child.stderr.on('data', d => { output += d.toString(); });
  for (let i = 0; i < 80; i++) {
    if (child.exitCode !== null) throw new Error(`Server exited: ${output}`);
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (r.status === 200) return child;
    } catch { /* server starting */ }
    await sleep(50);
  }
  child.kill();
  throw new Error(`Server did not start: ${output}`);
}
async function stopServer(child) {
  if (child.exitCode !== null) return;
  const done = new Promise(resolve => child.once('exit', resolve));
  child.kill();
  await done;
}

// Test tidak bergantung server produksi / data pengguna; pakai direktori temporary.
test('HTTP: register, login, dashboard, CRUD, logout, restart persist', async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'libraspace-test-'));
  const accountsFile = path.join(temp, 'accounts.json');
  const port = await randomPort();
  const base = `http://127.0.0.1:${port}`;
  let child;
  const send = async (url, data, cookie = '') => fetch(base + url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(data), redirect: 'manual',
  });
  try {
    child = await startServer(port, accountsFile);
    let r = await fetch(base + '/config.js');
    assert.equal(r.status, 200);
    const js = await r.text();
    assert.match(js, /"dataMode": "api"/);
    assert.match(js, /"environment": "test"/);
    assert.doesNotMatch(js, /accounts\.json/);
    r = await fetch(base + '/', { redirect: 'manual' });
    assert.equal(r.status, 302);
    assert.equal(r.headers.get('location'), '/login.html');
    r = await fetch(base + '/index.html', { redirect: 'manual' });
    assert.equal(r.status, 302);
    assert.match(r.headers.get('location'), /login\.html/);
    r = await fetch(base + '/api/books');
    assert.equal(r.status, 401);
    r = await fetch(base + '/api/stats');
    assert.equal(r.status, 401);
    r = await send('/api/auth/login', { email: 'tes@example.com', password: 'Wrong1234' });
    assert.equal(r.status, 401);

    const user = { name: 'Mahasiswa Penguji', studentId: '20261129001', email: 'tes@example.com', password: 'Rahasia1234', confirmPassword: 'Rahasia1234' };
    r = await send('/api/auth/register', { ...user, confirmPassword: 'Berbeda1234' });
    assert.equal(r.status, 400);
    r = await send('/api/auth/register', user);
    assert.equal(r.status, 201);
    const registered = await r.json();
    assert.equal(registered.data.email, user.email);
    assert.equal(registered.data.passwordHash, undefined);
    assert.equal(fs.existsSync(accountsFile), true);
    const persisted = fs.readFileSync(accountsFile, 'utf8');
    assert.doesNotMatch(persisted, /Rahasia1234/);
    assert.match(persisted, /passwordHash/);
    assert.match(persisted, /passwordSalt/);
    r = await send('/api/auth/register', user);
    assert.equal(r.status, 409);
    r = await send('/api/auth/login', { email: user.email, password: 'Salah12345' });
    assert.equal(r.status, 401);
    r = await send('/api/auth/login', { email: user.email, password: user.password, remember: true });
    assert.equal(r.status, 200);
    const cookieHeader = r.headers.get('set-cookie');
    assert.match(cookieHeader, /HttpOnly/i);
    assert.match(cookieHeader, /SameSite=Lax/i);
    const cookie = cookieHeader.split(';')[0];
    r = await fetch(base + '/', { headers: { Cookie: cookie }, redirect: 'manual' });
    assert.equal(r.status, 302);
    assert.equal(r.headers.get('location'), '/index.html');
    r = await fetch(base + '/index.html', { headers: { Cookie: cookie }, redirect: 'manual' });
    assert.equal(r.status, 200);
    r = await fetch(base + '/api/auth/me', { headers: { Cookie: cookie } });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).data.name, 'Mahasiswa Penguji');
    r = await fetch(base + '/api/books', { headers: { Cookie: cookie } });
    assert.equal(r.status, 200);
    const result = await r.json();
    assert.ok(result.data.length >= 8);

    const newBook = { title: 'Buku Pengujian Login', author: 'QA Testing', category: 'Teknologi', isbn: '9781234567897', publisher: 'QA', shelf: 'R-05', stock: 3, year: 2025 };
    r = await send('/api/books', newBook, cookie);
    assert.equal(r.status, 201);
    const createdBook = (await r.json()).data;
    r = await fetch(base + `/api/books/${createdBook.id}`, { headers: { Cookie: cookie } });
    assert.equal(r.status, 200);
    r = await fetch(base + `/api/books/${createdBook.id}`, { method: 'PUT', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...newBook, stock: 5 }) });
    assert.equal(r.status, 200);
    r = await fetch(base + `/api/books/${createdBook.id}`, { method: 'DELETE', headers: { Cookie: cookie } });
    assert.equal(r.status, 200);
    r = await send('/api/reset', {}, cookie);
    assert.equal(r.status, 200);

    // Lintas situs tidak boleh memicu POST memakai cookie dari browser.
    r = await fetch(base + '/api/reset', { method: 'POST', headers: { Cookie: cookie, Origin: 'https://attacker.example' } });
    assert.equal(r.status, 403);

    r = await send('/api/auth/logout', {}, cookie);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('set-cookie'), /Max-Age=0/);
    r = await fetch(base + '/api/books', { headers: { Cookie: cookie } });
    assert.equal(r.status, 401);
    r = await fetch(base + '/index.html', { headers: { Cookie: cookie }, redirect: 'manual' });
    assert.equal(r.status, 302);

    await stopServer(child);
    child = await startServer(port, accountsFile);
    r = await send('/api/auth/login', { email: user.email, password: user.password });
    assert.equal(r.status, 200, 'Akun yang tersimpan harus tetap bisa dipakai setelah restart');
  } finally {
    if (child) await stopServer(child);
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
