/* Autentikasi LibraSpace via REST API Node.js; cookie sesi HttpOnly. */
'use strict';
const params = new URLSearchParams(location.search);
const form = document.querySelector('form');
const msg = document.getElementById('message');
function showMessage(text, error=false) {
  msg.textContent = text;
  msg.className = 'message ' + (error ? 'error' : 'ok');
  msg.hidden = false;
}
async function postJSON(url, data) {
  let res;
  try {
    res = await window.libraFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(data) });
  } catch { throw new Error('Server tidak dapat dihubungi. Jalankan node server.js terlebih dahulu.'); }
  let body;
  try { body = await res.json(); } catch { throw new Error('Respons server tidak valid.'); }
  if (!res.ok || !body.ok) throw new Error(body.error || 'Permintaan gagal.');
  return body;
}
function submitting(yes) {
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = yes;
  btn.textContent = yes ? 'Memproses...' : (form.id === 'register-form' ? 'Daftar & Kembali ke Login →' : 'Masuk ke Dashboard →');
}
if (params.has('registered') && form?.id === 'login-form') showMessage('Pendaftaran berhasil. Silakan masuk menggunakan email dan password yang didaftarkan.');
if (params.has('logout') && form?.id === 'login-form') showMessage('Berhasil keluar. Sesi sudah diakhiri.');
if (params.has('login_required') && form?.id === 'login-form') showMessage('Silakan login untuk mengakses Dashboard.', true);
document.querySelectorAll('[data-show]').forEach(button => button.addEventListener('click', () => {
  const field = document.getElementById(button.dataset.show);
  if (!field) return;
  const concealed = field.type === 'password';
  field.type = concealed ? 'text' : 'password';
  button.textContent = concealed ? 'Sembunyi' : 'Lihat';
  button.setAttribute('aria-label', concealed ? 'Sembunyikan password' : 'Tampilkan password');
}));
if (form?.id === 'login-form') form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  submitting(true);
  try {
    await postJSON('/api/auth/login', {
      email: form.elements.email.value.trim(), password: form.elements.password.value,
      remember: form.querySelector('input[type="checkbox"]').checked,
    });
    location.replace('/index.html');
  } catch (err) { showMessage(err.message, true); submitting(false); }
});
if (form?.id === 'register-form') form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = Object.fromEntries(new FormData(form));
  if (data.password !== data.confirmPassword) { showMessage('Konfirmasi password tidak sama.', true); return; }
  if (!/[a-zA-Z]/.test(data.password) || !/[0-9]/.test(data.password)) { showMessage('Password harus memuat huruf dan angka.', true); return; }
  if (!document.getElementById('terms').checked) { showMessage('Centang persetujuan terlebih dahulu.', true); return; }
  submitting(true);
  try {
    await postJSON('/api/auth/register', { name: data.name, studentId: data.studentId, email: data.email, password: data.password, confirmPassword: data.confirmPassword });
    location.replace('/login.html?registered=1');
  } catch (err) { showMessage(err.message, true); submitting(false); }
});
