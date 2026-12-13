'use strict';
// Penyimpanan akun lokal sederhana untuk PRAKTIKUM; bukan pengganti DB produksi.
// Kata sandi disimpan sebagai hash scrypt + salt, bukan plaintext.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ACCOUNTS_FILE = process.env.ACCOUNTS_FILE || path.join(__dirname, 'data', 'accounts.json');
const SESSION_TTL = 8 * 60 * 60 * 1000; // 8 jam
const REMEMBER_TTL = 7 * 24 * 60 * 60 * 1000; // 7 hari
const sessions = new Map();

function loadAccounts() {
  try {
    const content = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));
    if (!Array.isArray(content)) throw new Error('Format harus array akun.');
    return content;
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw new Error(`Tidak dapat membaca berkas akun (${ACCOUNTS_FILE}): ${err.message}`);
  }
}
let accounts = loadAccounts();

function persistAccounts(nextAccounts) {
  fs.mkdirSync(path.dirname(ACCOUNTS_FILE), { recursive: true });
  const temp = `${ACCOUNTS_FILE}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify(nextAccounts, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
    fs.renameSync(temp, ACCOUNTS_FILE);
  } finally {
    try { fs.unlinkSync(temp); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
}
function hashPassword(password, salt) {
  return crypto.scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex');
}
function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email, studentId: user.studentId, role: user.role, createdAt: user.createdAt };
}
function register({ name, email, studentId, password }) {
  if (accounts.some((u) => u.email === email)) return null;
  if (accounts.some((u) => u.studentId === studentId)) return null;
  const salt = crypto.randomBytes(16).toString('hex');
  const user = {
    id: crypto.randomUUID(), name, email, studentId,
    role: 'pengguna', // Belum ada pemisahan izin petugas/anggota pada praktikum ini.
    passwordSalt: salt, passwordHash: hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };
  const updated = [...accounts, user];
  persistAccounts(updated); // Ubah array hanya setelah penyimpanan berhasil.
  accounts = updated;
  return safeUser(user);
}
function verify(email, password) {
  const user = accounts.find((u) => u.email === email);
  if (!user) {
    // Hindari respons berbeda jauh antara email ada/tidak.
    hashPassword(password, '00000000000000000000000000000000');
    return null;
  }
  try {
    const expected = Buffer.from(user.passwordHash, 'hex');
    const supplied = Buffer.from(hashPassword(password, user.passwordSalt), 'hex');
    if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return null;
    return safeUser(user);
  } catch { return null; }
}
function createSession(userId, remember) {
  const token = crypto.randomBytes(32).toString('base64url');
  const ttl = remember ? REMEMBER_TTL : SESSION_TTL;
  sessions.set(crypto.createHash('sha256').update(token).digest('hex'), { userId, expiresAt: Date.now() + ttl });
  return { token, ttl };
}
function cookieToken(req) {
  const header = req.headers.cookie || '';
  const match = header.match(/(?:^|;\s*)libraspace_session=([^;]+)/);
  return match ? match[1] : null;
}
function getCurrentUser(req) {
  const token = cookieToken(req);
  if (!token) return null;
  const key = crypto.createHash('sha256').update(token).digest('hex');
  const session = sessions.get(key);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) { sessions.delete(key); return null; }
  const user = accounts.find((u) => u.id === session.userId);
  return user ? safeUser(user) : null;
}
function invalidateSession(req) {
  const token = cookieToken(req);
  if (token) sessions.delete(crypto.createHash('sha256').update(token).digest('hex'));
}
function sessionCookie(req, token, ttl) {
  const secure = req.socket.encrypted || process.env.FORCE_SECURE_COOKIES === 'true';
  return `libraspace_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(ttl / 1000)}${secure ? '; Secure' : ''}`;
}
function clearCookie(req) {
  const secure = req.socket.encrypted || process.env.FORCE_SECURE_COOKIES === 'true';
  return `libraspace_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;
}
module.exports = { register, verify, createSession, getCurrentUser, invalidateSession, sessionCookie, clearCookie, ACCOUNTS_FILE };
