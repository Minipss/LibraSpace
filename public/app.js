'use strict';

/**
 * LibraSpace — Frontend murni HTML/CSS/JavaScript (tanpa framework).
 * Semua data diambil dari backend REST API di server.js.
 *
 * CRUD lengkap untuk 3 entitas:
 *   C (Create)  → tombol "Tambah ..." → form modal → POST /api/:type
 *   R (Read)    → tabel + pencarian/filter/sort/paginasi, dan modal Detail → GET /api/:type(/:id)
 *   U (Update)  → tombol Edit → form modal → PUT /api/:type/:id
 *   D (Delete)  → tombol Hapus → dialog konfirmasi → DELETE /api/:type/:id
 */

/* ------------------------------------------------------------------ */
/* State & utilitas                                                    */
/* ------------------------------------------------------------------ */
const PER_PAGE = 8;
const freshView = (sortKey) => ({ q: '', filter: 'all', filter2: 'all', sort: { key: sortKey, dir: 'asc' }, page: 1 });
const state = {
  page: 'dashboard', loading: true,
  books: [], members: [], loans: [], stats: {},
  view: { books: freshView('title'), members: freshView('name'), loans: freshView('id') },
};
state.view.loans.sort.dir = 'desc';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const icon = (id, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${id}"></use></svg>`;
const clean = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => isoOf(new Date());
function addDays(iso, days) { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + days); return isoOf(d); }
function fmtDate(date) { if (!date) return '-'; return new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }); }
function fmtDateTime(iso) { if (!iso) return '-'; return new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
const initials = (t) => String(t || '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
const hashNum = (s) => [...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0);
const pill = (text, color) => `<span class="pill ${color}">${clean(text)}</span>`;
const LOAN_STATUS = { dipinjam: ['Dipinjam', 'green'], terlambat: ['Terlambat', 'red'], dikembalikan: ['Dikembalikan', 'gray'] };
const loanPill = (l) => pill(...LOAN_STATUS[l.status]);
const LABEL = { books: 'Buku', members: 'Anggota', loans: 'Peminjaman' };

async function api(url, options = {}) {
  let res;
  try { res = await window.libraFetch(url, { headers: { 'Content-Type': 'application/json' }, ...options }); }
  catch { throw new Error('Tidak dapat terhubung ke server. Pastikan "node server.js" masih berjalan.'); }
  let body;
  try { body = await res.json(); } catch { throw new Error('Respons server tidak valid.'); }
  if (res.status === 401) { location.replace('/login.html?login_required=1'); throw new Error('Sesi berakhir. Silakan login kembali.'); }
  if (!res.ok || !body.ok) throw new Error(body.error || 'Permintaan gagal diproses.');
  return body;
}
async function refresh() {
  const [books, members, loans, stats] = await Promise.all([api('/api/books'), api('/api/members'), api('/api/loans'), api('/api/stats')]);
  Object.assign(state, { books: books.data, members: members.data, loans: loans.data, stats: stats.data, loading: false });
  render();
}

function toast(message, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${icon(type === 'error' ? 'alert' : 'check')}<span>${clean(message)}</span><button class="toast-close" aria-label="Tutup">${icon('x')}</button>`;
  const remove = () => { el.classList.add('leaving'); setTimeout(() => el.remove(), 200); };
  el.querySelector('.toast-close').onclick = remove;
  $('#toast-area').append(el);
  $$('#toast-area .toast:not(.leaving)').slice(0, -3).forEach((t) => t.remove());
  setTimeout(remove, 4500);
}

/* ------------------------------------------------------------------ */
/* Halaman & navigasi (hash routing: #books, #members, #loans)         */
/* ------------------------------------------------------------------ */
const pages = {
  dashboard: { crumb: 'Dashboard', eyebrow: 'OVERVIEW', title: 'Dashboard Perpustakaan', subtitle: 'Ringkasan koleksi, anggota, dan transaksi peminjaman hari ini.' },
  books: { crumb: 'Koleksi Buku', eyebrow: 'MANAJEMEN KOLEKSI', title: 'Koleksi Buku', subtitle: 'Tambah, lihat detail, edit, dan hapus data buku beserta stoknya.' },
  members: { crumb: 'Data Anggota', eyebrow: 'MANAJEMEN ANGGOTA', title: 'Data Anggota', subtitle: 'Kelola keanggotaan perpustakaan dan riwayat peminjam.' },
  team: { crumb: 'Profil Kelompok', eyebrow: 'MEET THE TEAM', title: 'Profil Kelompok', subtitle: 'Kenali tim pengembang di balik aplikasi LibraSpace.' },
  loans: { crumb: 'Peminjaman', eyebrow: 'TRANSAKSI PERPUSTAKAAN', title: 'Peminjaman Buku', subtitle: 'Buat transaksi, ubah jadwal, proses pengembalian, atau hapus riwayat.' },
};
function setPage(page) {
  if (!pages[page]) page = 'dashboard';
  if (location.hash.slice(1) !== page) history.replaceState(null, '', `#${page}`);
  state.page = page;
  toggleSidebar(false);
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function toggleSidebar(show) {
  $('#sidebar').classList.toggle('show', show);
  $('#sidebar-overlay').classList.toggle('show', show);
}

function render() {
  const meta = pages[state.page];
  $('#breadcrumb-page').textContent = meta.crumb;
  $('#page-eyebrow').textContent = meta.eyebrow;
  $('#page-title').textContent = meta.title;
  $('#page-subtitle').textContent = meta.subtitle;
  document.title = `${meta.crumb} — LibraSpace`;
  $$('.nav-link').forEach((b) => b.classList.toggle('active', b.dataset.page === state.page));
  $('#count-books').textContent = state.books.length || '';
  $('#count-members').textContent = state.members.length || '';
  $('#count-loans').textContent = state.stats.activeLoans || '';
  const newBtn = { books: 'Tambah Buku', members: 'Tambah Anggota', loans: 'Peminjaman Baru' }[state.page];
  $('#page-header-actions').innerHTML = newBtn ? `<button class="btn btn-primary" data-action="new" data-type="${state.page}" title="Pintasan: N">${icon('plus')} ${newBtn}</button>` : '';
  if (state.page === 'team') { $('#page-content').innerHTML = renderTeam(); return; }
  if (state.loading) { $('#page-content').innerHTML = skeleton(); return; }
  if (state.page === 'dashboard') $('#page-content').innerHTML = renderDashboard();
  else { $('#page-content').innerHTML = renderListPage(state.page); renderTable(); }
}
function renderTeam(){
 const team=[
  {name:'Najla Tsabita Afiyah',nim:'103012400305',role:'Ketua Kelompok',file:'najla.webp',pos:'50% 27%',desc:'Koordinasi tim dan pengelolaan proyek.',ico:'users',color:'mint'},
  {name:'Azmi Hanif Fauzil Islami',nim:'103012430018',role:'Front-end Developer',file:'azmi.webp',pos:'64% 43%',desc:'Pengembangan antarmuka pengguna.',ico:'code',color:'amber'},
  {name:'Rahmatul Akbar Alim',nim:'103012400172',role:'Back-end Developer',file:'alim.webp',pos:'54% 70%',desc:'Pengembangan logika dan layanan aplikasi.',ico:'box',color:'blue'},
  {name:'Pascal Zaidane Athallah',nim:'103012400033',role:'UI/UX Designer',file:'pascal.webp',pos:'65% 55%',desc:'Perancangan pengalaman dan desain visual.',ico:'grid',color:'violet'}
 ];
 return `<div class="team-studio">
  <section class="team-hero" aria-labelledby="team-main-title">
    <div class="team-hero-copy"><div class="team-kicker"><span></span> LIBRASPACE STUDIO <i></i> TUGAS 12</div><h2 id="team-main-title">Empat peran.<br><em>Satu visi.</em></h2><p>Di balik setiap fitur LibraSpace, ada kolaborasi, kreativitas, dan semangat untuk membuat akses perpustakaan lebih sederhana.</p><div class="team-hero-meta"><span>${icon('book-open')} Digital Library</span><span>${icon('code')} Cloud Computing Project</span></div></div>
    <div class="team-art" aria-hidden="true"><div class="team-orbit orbit-one"></div><div class="team-orbit orbit-two"></div><div class="team-orbit orbit-three"></div><div class="team-art-core">${icon('book-open')}</div><span class="team-satellite sat-one">${icon('users')}</span><span class="team-satellite sat-two">${icon('code')}</span><span class="team-satellite sat-three">${icon('box')}</span><span class="team-satellite sat-four">${icon('grid')}</span><div class="team-art-caption"><strong>04</strong><span>PEOPLE.<br>ONE PROJECT.</span></div></div>
  </section>
  <section class="team-members" aria-labelledby="team-members-title"><div class="team-heading"><div><div class="team-section-index"><span>01</span> THE PEOPLE</div><h2 id="team-members-title">Kenali tim kami.</h2><p>Keahlian berbeda, tujuan yang sama.</p></div><span class="team-section-count">04 / Anggota</span></div>
  <div class="team-grid">${team.map((m,i)=>`<article class="team-card team-${m.color}"><div class="team-portrait"><img src="/team/${m.file}" alt="Foto ${clean(m.name)}" style="object-position:${m.pos}"><span class="team-number">0${i+1}</span><div class="team-photo-role">${icon(m.ico)}</div></div><div class="team-details"><div class="team-role"><span></span>${clean(m.role)}</div><h3>${clean(m.name)}</h3><div class="team-nim"><span>NIM</span><strong>${clean(m.nim)}</strong></div><p>${clean(m.desc)}</p></div></article>`).join('')}</div></section>
  <section class="team-moments" aria-labelledby="team-moments-title"><div class="team-heading"><div><div class="team-section-index"><span>02</span> BEHIND THE PROJECT</div><h2 id="team-moments-title">Cerita di balik layar.</h2></div><span class="team-section-count">Team journal / 2026</span></div><figure class="team-feature"><div class="team-feature-image"><img src="/team/kebersamaan.webp" alt="Dokumentasi kebersamaan tim LibraSpace saat berkumpul"><div class="team-feature-tag"><span></span> TEAM MOMENTS</div></div><figcaption><div class="team-story"><div class="team-kicker">THE HUMAN SIDE OF TECH</div><h3>Lebih dari<br>sekadar <em>kode.</em></h3><p>Dari berbagi ide hingga bekerja bersama, setiap proses menjadi bagian dari cerita LibraSpace. Kami belajar bahwa teknologi yang baik dimulai dari kerja sama yang baik.</p></div><div class="team-values"><div><b>01</b><span>Belajar bersama</span></div><div><b>02</b><span>Berkolaborasi</span></div><div><b>03</b><span>Berkarya</span></div></div></figcaption></figure></section>
  <section class="team-end"><div class="team-end-brand">${icon('book-open')}<div><strong>Libra<span>Space.</span></strong><small>BUILT TOGETHER</small></div></div><p>Proyek praktikum · Komputasi Awan dan Terdistribusi</p><button type="button" class="team-back" data-action="navigate" data-page="dashboard">Kembali ke Dashboard ${icon('arrow')}</button></section>
 </div>`;
}
function skeleton() {
  return `<div class="skeleton-grid">${'<div class="skeleton"></div>'.repeat(4)}</div><div class="skeleton tall"></div>`;
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */
function metric(num, label, ico, hint, hintColor = '') {
  return `<div class="metric-card"><div class="metric-head"><span class="metric-icon">${icon(ico)}</span><small class="${hintColor}">${clean(hint)}</small></div><div class="metric-value">${num}</div><div class="metric-label">${clean(label)}</div></div>`;
}
function renderDashboard() {
  const s = state.stats;
  const overdue = state.loans.filter((l) => l.status === 'terlambat');
  const alert = overdue.length ? `<div class="alert-bar">${icon('alert')}<div><strong>${overdue.length} peminjaman melewati jatuh tempo.</strong> ${overdue.slice(0, 3).map((l) => `${clean(l.memberName)} — <em>${clean(l.bookTitle)}</em> (${l.daysLate} hari)`).join('; ')}</div><button class="btn btn-sm btn-secondary" data-action="goto-overdue">Tinjau</button></div>` : '';
  const recent = state.loans.slice(0, 5).map((l) => `<tr class="clickable" data-detail="loans" data-id="${clean(l.id)}"><td><div class="member-cell">${avatar(l.memberName)}<div><div class="cell-title">${clean(l.memberName)}</div><div class="cell-sub">${clean(l.id)} · ${fmtDate(l.borrowDate)}</div></div></div></td><td><span class="cell-title">${clean(l.bookTitle)}</span></td><td>${loanPill(l)}</td></tr>`).join('') || emptyRow(3, 'Belum ada transaksi');
  const stock = [...state.books].sort((a, b) => (a.available / (a.stock || 1)) - (b.available / (b.stock || 1))).slice(0, 4);
  const stockHTML = stock.map((b) => { const pct = b.stock ? Math.round(b.available / b.stock * 100) : 0; return `<button class="stock-item" data-detail="books" data-id="${clean(b.id)}"><div class="stock-row"><span>${clean(b.title)}</span><strong>${b.available}/${b.stock}</strong></div><div class="progress-track"><div class="progress-bar ${pct <= 25 ? 'low' : pct <= 50 ? 'mid' : ''}" style="width:${pct}%"></div></div></button>`; }).join('') || '<p class="helper-line">Belum ada buku.</p>';
  const maxCat = Math.max(1, ...(s.categories || []).map((c) => c.copies));
  const cats = (s.categories || []).map((c, i) => `<div class="cat-row"><span class="cat-dot c${i % 5}"></span><span class="cat-name">${clean(c.name)}</span><div class="cat-track"><div class="cat-bar c${i % 5}" style="width:${Math.round(c.copies / maxCat * 100)}%"></div></div><strong>${c.copies}</strong></div>`).join('') || '<p class="helper-line">Belum ada kategori.</p>';
  const dueSoon = state.loans.filter((l) => l.status === 'dipinjam' && l.daysLeft <= 3).sort((a, b) => a.daysLeft - b.daysLeft);
  const dueHTML = dueSoon.map((l) => `<div class="mini-loan clickable" data-detail="loans" data-id="${clean(l.id)}"><div><div class="cell-title">${clean(l.bookTitle)}</div><div class="cell-sub">${clean(l.memberName)}</div></div>${pill(l.daysLeft === 0 ? 'Hari ini' : `${l.daysLeft} hari lagi`, 'orange')}</div>`).join('') || '<p class="helper-line muted-center">Tidak ada yang jatuh tempo dalam 3 hari.</p>';
  return `
    ${alert}
    <section class="dashboard-cards" aria-label="Statistik perpustakaan">
      ${metric(s.titles, 'Judul buku', 'book-open', `${s.copies} eksemplar`)}
      ${metric(s.available, 'Eksemplar tersedia', 'box', `${s.copies ? Math.round(s.available / s.copies * 100) : 0}% stok`)}
      ${metric(s.activeMembers, 'Anggota aktif', 'users', `dari ${s.members}`)}
      ${metric(s.activeLoans, 'Sedang dipinjam', 'repeat', s.overdue ? `${s.overdue} terlambat` : 'Terkontrol', s.overdue ? 'warn' : '')}
    </section>
    <section class="hero"><div class="hero-copy"><div class="hero-tag">LIBRARY MANAGEMENT SYSTEM</div><h2>Semua koleksi, dalam satu kendali.</h2><p>Catat peminjaman dengan cepat, periksa ketersediaan buku, dan jaga riwayat transaksi tetap teratur tanpa database.</p><div class="hero-actions"><button type="button" class="hero-btn" data-action="new" data-type="loans">Buat Peminjaman ${icon('arrow')}</button><button type="button" class="hero-btn ghost" data-action="new" data-type="books">${icon('plus')} Tambah Buku</button></div></div><div class="hero-illustration"><div class="hero-circle">${icon('book-open')}</div><div class="hero-float one">${icon('check')}</div><div class="hero-float two">${icon('library')}</div></div></section>
    <section class="dashboard-grid">
      <div class="panel"><div class="panel-header"><div><h2 class="panel-title">Transaksi Terbaru</h2><p class="panel-subtitle">Klik baris untuk melihat detail</p></div><button type="button" class="text-action" data-action="navigate" data-page="loans">Lihat semua ${icon('arrow')}</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>ANGGOTA</th><th>BUKU</th><th>STATUS</th></tr></thead><tbody>${recent}</tbody></table></div></div>
      <div class="panel"><div class="panel-header"><div><h2 class="panel-title">Stok Menipis</h2><p class="panel-subtitle">4 judul dengan ketersediaan terendah</p></div>${icon('trending')}</div><div class="stock-list">${stockHTML}</div></div>
    </section>
    <section class="dashboard-grid even">
      <div class="panel"><div class="panel-header"><div><h2 class="panel-title">Eksemplar per Kategori</h2><p class="panel-subtitle">Total stok fisik tiap kategori</p></div></div>${cats}</div>
      <div class="panel"><div class="panel-header"><div><h2 class="panel-title">Segera Jatuh Tempo</h2><p class="panel-subtitle">Peminjaman yang berakhir ≤ 3 hari</p></div>${icon('calendar')}</div><div class="mini-list">${dueHTML}</div></div>
    </section>`;
}
const avatar = (name) => `<div class="member-avatar a${hashNum(name) % 4}">${clean(initials(name))}</div>`;
function emptyRow(cols, title = 'Data tidak ditemukan', sub = 'Coba ubah kata kunci atau filter.') {
  return `<tr class="empty"><td colspan="${cols}" class="empty-row"><div class="empty-icon">${icon('search')}</div><strong>${clean(title)}</strong><div class="cell-sub">${clean(sub)}</div></td></tr>`;
}

/* ------------------------------------------------------------------ */
/* Definisi tabel (Read): kolom, pencarian, filter, sort              */
/* ------------------------------------------------------------------ */
const bookThumb = (b) => `<span class="book-thumb c${hashNum(b.id) % 4}">${icon('book-open')}</span>`;
const viewBtn = (type, id) => `<button class="icon-btn" title="Lihat detail" aria-label="Lihat detail" data-action="view" data-type="${type}" data-id="${clean(id)}">${icon('eye')}</button>`;
const editBtn = (type, id) => `<button class="icon-btn" title="Edit" aria-label="Edit data" data-action="edit" data-type="${type}" data-id="${clean(id)}">${icon('edit')}</button>`;
const delBtn = (type, id) => `<button class="icon-btn danger" title="Hapus" aria-label="Hapus data" data-action="delete" data-type="${type}" data-id="${clean(id)}">${icon('trash')}</button>`;

const TABLES = {
  books: {
    title: 'Daftar Koleksi', search: 'Cari judul, penulis, ISBN, rak…',
    text: (b) => [b.id, b.title, b.author, b.category, b.isbn, b.publisher, b.shelf].join(' '),
    filters: () => [
      { key: 'filter', label: 'Kategori', options: [['all', 'Semua kategori'], ...[...new Set(state.books.map((b) => b.category))].sort().map((c) => [c, c])] },
      { key: 'filter2', label: 'Ketersediaan', options: [['all', 'Semua stok'], ['tersedia', 'Tersedia'], ['habis', 'Habis']] },
    ],
    match: (b, v) => (v.filter === 'all' || b.category === v.filter) && (v.filter2 === 'all' || (v.filter2 === 'tersedia' ? b.available > 0 : b.available <= 0)),
    cols: [
      { key: 'title', label: 'Judul & Penulis', cell: (b) => `<div class="book-cell">${bookThumb(b)}<div><div class="cell-title">${clean(b.title)}</div><div class="cell-sub">${clean(b.author)}${b.year ? ` · ${b.year}` : ''}</div></div></div>` },
      { key: 'id', label: 'Kode', cell: (b) => `<span class="id-mono">${clean(b.id)}</span>` },
      { key: 'category', label: 'Kategori', cell: (b) => pill(b.category, 'blue') },
      { key: 'shelf', label: 'Rak', cell: (b) => clean(b.shelf || '-') },
      { key: 'stock', label: 'Total', num: true, cell: (b) => b.stock },
      { key: 'available', label: 'Tersedia', num: true, cell: (b) => `<strong class="${b.available ? '' : 'text-red'}">${b.available}</strong>` },
      { key: 'status', label: 'Status', sortVal: (b) => b.available, cell: (b) => pill(b.available > 0 ? 'Tersedia' : 'Habis', b.available > 0 ? 'green' : 'red') },
    ],
    actions: (b) => viewBtn('books', b.id) + editBtn('books', b.id) + delBtn('books', b.id),
    csv: [['ID', 'id'], ['Judul', 'title'], ['Penulis', 'author'], ['Kategori', 'category'], ['Penerbit', 'publisher'], ['Tahun', 'year'], ['Rak', 'shelf'], ['ISBN', 'isbn'], ['Stok', 'stock'], ['Dipinjam', 'borrowed'], ['Tersedia', 'available']],
    note: 'Buku yang memiliki riwayat transaksi tidak dapat dihapus sebelum transaksinya dihapus. Stok total tidak boleh lebih kecil dari jumlah yang sedang dipinjam.',
  },
  members: {
    title: 'Daftar Anggota', search: 'Cari nama, NIM, email, telepon…',
    text: (m) => [m.id, m.name, m.studentId, m.email, m.phone].join(' '),
    filters: () => [{ key: 'filter', label: 'Status', options: [['all', 'Semua status'], ['aktif', 'Aktif'], ['nonaktif', 'Nonaktif']] }],
    match: (m, v) => v.filter === 'all' || m.status === v.filter,
    cols: [
      { key: 'name', label: 'Nama Anggota', cell: (m) => `<div class="member-cell">${avatar(m.name)}<div><div class="cell-title">${clean(m.name)}</div><div class="cell-sub">${clean(m.id)}</div></div></div>` },
      { key: 'studentId', label: 'NIM / ID', cell: (m) => `<span class="id-mono">${clean(m.studentId)}</span>` },
      { key: 'email', label: 'Kontak', cell: (m) => `<div>${clean(m.email || '-')}</div><div class="cell-sub">${clean(m.phone || '')}</div>` },
      { key: 'borrowed', label: 'Pinjaman Aktif', num: true, cell: (m) => `${m.borrowed} buku` },
      { key: 'status', label: 'Status', cell: (m) => pill(m.status === 'aktif' ? 'Aktif' : 'Nonaktif', m.status === 'aktif' ? 'green' : 'gray') },
    ],
    actions: (m) => viewBtn('members', m.id) + editBtn('members', m.id) + delBtn('members', m.id),
    csv: [['ID', 'id'], ['Nama', 'name'], ['NIM', 'studentId'], ['Email', 'email'], ['Telepon', 'phone'], ['Status', 'status'], ['Bergabung', 'joinedAt'], ['Pinjaman aktif', 'borrowed']],
    note: 'Anggota dengan peminjaman aktif tidak dapat dinonaktifkan. Anggota yang memiliki riwayat transaksi tidak dapat dihapus.',
  },
  loans: {
    title: 'Riwayat Transaksi', search: 'Cari ID, peminjam, judul buku…',
    text: (l) => [l.id, l.bookTitle, l.memberName, l.notes].join(' '),
    filters: () => [{ key: 'filter', label: 'Status', options: [['all', 'Semua status'], ['dipinjam', 'Dipinjam'], ['terlambat', 'Terlambat'], ['dikembalikan', 'Dikembalikan']] }],
    match: (l, v) => v.filter === 'all' || l.status === v.filter,
    cols: [
      { key: 'id', label: 'ID / Tgl Pinjam', cell: (l) => `<div class="cell-title">${clean(l.id)}</div><div class="cell-sub">${fmtDate(l.borrowDate)}</div>` },
      { key: 'memberName', label: 'Peminjam', cell: (l) => `<div class="cell-title">${clean(l.memberName)}</div><div class="cell-sub">${clean(l.memberId)}</div>` },
      { key: 'bookTitle', label: 'Buku', cell: (l) => `<div class="cell-title">${clean(l.bookTitle)}</div><div class="cell-sub">${clean(l.bookId)}</div>` },
      { key: 'dueDate', label: 'Jatuh Tempo', cell: (l) => `<div>${fmtDate(l.dueDate)}</div><div class="cell-sub ${l.status === 'terlambat' ? 'text-red' : ''}">${l.status === 'terlambat' ? `lewat ${l.daysLate} hari` : l.status === 'dipinjam' ? `${l.daysLeft} hari lagi` : ''}</div>` },
      { key: 'returnedAt', label: 'Kembali', cell: (l) => fmtDate(l.returnedAt) },
      { key: 'status', label: 'Status', cell: loanPill },
    ],
    actions: (l) => (l.returnedAt ? '' : `<button type="button" class="return-btn" data-action="return" data-id="${clean(l.id)}">${icon('check')} Kembalikan</button>`) + viewBtn('loans', l.id) + editBtn('loans', l.id) + delBtn('loans', l.id),
    csv: [['ID', 'id'], ['ID Anggota', 'memberId'], ['Peminjam', 'memberName'], ['ID Buku', 'bookId'], ['Buku', 'bookTitle'], ['Tgl Pinjam', 'borrowDate'], ['Jatuh Tempo', 'dueDate'], ['Tgl Kembali', 'returnedAt'], ['Status', 'status'], ['Catatan', 'notes']],
    note: 'Klik "Kembalikan" untuk mencatat pengembalian. Pengembalian yang keliru dapat dibatalkan dari halaman detail transaksi.',
  },
};

function filteredRows(type) {
  const t = TABLES[type], v = state.view[type];
  const q = v.q.trim().toLowerCase();
  const rows = state[type].filter((r) => (!q || t.text(r).toLowerCase().includes(q)) && t.match(r, v));
  const col = t.cols.find((c) => c.key === v.sort.key);
  const val = (r) => (col?.sortVal ? col.sortVal(r) : r[v.sort.key]) ?? '';
  const dir = v.sort.dir === 'asc' ? 1 : -1;
  return rows.sort((a, b) => {
    const x = val(a), y = val(b);
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'id', { numeric: true })) * dir;
  });
}

function renderListPage(type) {
  const t = TABLES[type], v = state.view[type];
  const filters = t.filters().map((f) => `<select class="filter-select" data-filter="${f.key}" aria-label="${f.label}">${f.options.map(([val, lab]) => `<option value="${clean(val)}" ${v[f.key] === val ? 'selected' : ''}>${clean(lab)}</option>`).join('')}</select>`).join('');
  const head = t.cols.map((c) => `<th class="sortable ${c.num ? 'num' : ''}" data-sort="${c.key}" aria-sort="${v.sort.key === c.key ? (v.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><button type="button">${clean(c.label.toUpperCase())}<span class="sort-ind">${v.sort.key === c.key ? (v.sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span></button></th>`).join('') + '<th class="actions-col">AKSI</th>';
  return `
    <section class="panel list-panel">
      <div class="list-header">
        <div><h2 class="panel-title">${t.title}</h2><p class="panel-subtitle" id="list-total"></p></div>
        <div class="toolbar">
          <label class="search-box">${icon('search')}<input type="search" id="search-input" autocomplete="off" placeholder="${t.search}" value="${clean(v.q)}" aria-label="Cari data"><kbd>/</kbd></label>
          ${filters}
          <button class="btn btn-secondary btn-sm" data-action="export" title="Unduh data yang sedang tampil sebagai CSV">${icon('download')} CSV</button>
        </div>
      </div>
      <div class="table-wrap"><table class="data-table full-table responsive"><thead><tr>${head}</tr></thead><tbody id="table-body"></tbody></table></div>
      <div class="table-bottom"><span id="table-count"></span><div class="pager" id="pager"></div></div>
    </section>
    <div class="info-note">${icon('info')} ${t.note}</div>`;
}

function renderTable() {
  const type = state.page, t = TABLES[type], v = state.view[type];
  const rows = filteredRows(type);
  const pagesCount = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  v.page = Math.min(Math.max(1, v.page), pagesCount);
  const slice = rows.slice((v.page - 1) * PER_PAGE, v.page * PER_PAGE);
  const hasFilter = v.q || v.filter !== 'all' || v.filter2 !== 'all';
  $('#table-body').innerHTML = slice.map((r) => `<tr class="clickable" data-detail="${type}" data-id="${clean(r.id)}">${t.cols.map((c) => `<td data-label="${clean(c.label)}" class="${c.num ? 'num' : ''}">${c.cell(r)}</td>`).join('')}<td class="actions-col"><div class="cell-actions">${t.actions(r)}</div></td></tr>`).join('')
    || (state[type].length
      ? emptyRow(t.cols.length + 1)
      : emptyRow(t.cols.length + 1, `Belum ada data ${LABEL[type].toLowerCase()}`, 'Klik tombol tambah di kanan atas untuk membuat data pertama.'));
  $('#list-total').textContent = `${state[type].length} data tercatat${hasFilter ? ` · ${rows.length} cocok dengan filter` : ''}`;
  const clearBtn = hasFilter ? ` · <button class="link-btn" data-action="clear-filter">Hapus filter</button>` : '';
  $('#table-count').innerHTML = (rows.length ? `Menampilkan <strong>${(v.page - 1) * PER_PAGE + 1}–${Math.min(v.page * PER_PAGE, rows.length)}</strong> dari <strong>${rows.length}</strong> data` : 'Tidak ada data') + clearBtn;
  const btn = (p, label, dis, cur) => `<button class="page-btn ${cur ? 'current' : ''}" data-goto="${p}" ${dis ? 'disabled' : ''} aria-label="Halaman ${p}">${label}</button>`;
  $('#pager').innerHTML = pagesCount > 1 ? btn(v.page - 1, '‹', v.page === 1) + Array.from({ length: pagesCount }, (_, i) => btn(i + 1, i + 1, false, i + 1 === v.page)).join('') + btn(v.page + 1, '›', v.page === pagesCount) : '';
  $$('th.sortable').forEach((th) => {
    const active = th.dataset.sort === v.sort.key;
    th.setAttribute('aria-sort', active ? (v.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
    th.querySelector('.sort-ind').textContent = active ? (v.sort.dir === 'asc' ? '▲' : '▼') : '↕';
    th.classList.toggle('sorted', active);
  });
}

function exportCSV() {
  const type = state.page, t = TABLES[type];
  const rows = filteredRows(type);
  const esc = (x) => `"${String(x ?? '').replace(/"/g, '""')}"`;
  const csv = [t.csv.map(([h]) => esc(h)).join(','), ...rows.map((r) => t.csv.map(([, k]) => esc(r[k])).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `libraspace-${type}-${todayISO()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`${rows.length} baris diekspor ke CSV.`);
}

/* ------------------------------------------------------------------ */
/* Modal umum                                                          */
/* ------------------------------------------------------------------ */
let lastFocus = null;
function showModal(html, size = '') {
  lastFocus = document.activeElement;
  $('#modal-root').innerHTML = `<div class="modal-backdrop" data-backdrop="true"><div class="modal ${size}" role="dialog" aria-modal="true" aria-labelledby="modal-title">${html}</div></div>`;
  document.body.classList.add('modal-open');
  const first = $('#modal-root [autofocus]') || $('#modal-root input, #modal-root select, #modal-root textarea, #modal-root .modal-footer .btn');
  first?.focus();
}
function closeModal() {
  if (confirmResolver) { confirmResolver(false); confirmResolver = null; }
  $('#modal-root').innerHTML = '';
  document.body.classList.remove('modal-open');
  lastFocus?.focus?.();
}
const modalHeader = (title, sub, ico = '') => `<div class="modal-header"><div class="modal-head-left">${ico ? `<span class="modal-icon">${icon(ico)}</span>` : ''}<div><h2 id="modal-title">${title}</h2><p>${sub}</p></div></div><button class="icon-btn" type="button" data-action="close" aria-label="Tutup dialog">${icon('x')}</button></div>`;

/* Dialog konfirmasi kustom (pengganti window.confirm) */
let confirmResolver = null;
function confirmDialog({ title, message, confirmText = 'Ya, lanjutkan', danger = false, ico = 'alert' }) {
  return new Promise((resolve) => {
    showModal(`<div class="confirm-body"><div class="confirm-icon ${danger ? 'danger' : ''}">${icon(ico)}</div><h2 id="modal-title">${title}</h2><p>${message}</p><div class="modal-footer center"><button class="btn btn-secondary" data-action="close">Batal</button><button class="btn ${danger ? 'btn-danger-solid' : 'btn-primary'}" data-action="confirm-yes" autofocus>${confirmText}</button></div></div>`, 'small');
    confirmResolver = resolve;
  });
}

/* ------------------------------------------------------------------ */
/* READ: modal detail                                                  */
/* ------------------------------------------------------------------ */
const dl = (pairs) => `<dl class="detail-list">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
function historyList(loans, show) {
  if (!loans.length) return '<p class="helper-line muted-center">Belum ada riwayat peminjaman.</p>';
  return `<div class="history">${loans.map((l) => `<button class="history-item" data-detail="loans" data-id="${clean(l.id)}"><div><div class="cell-title">${clean(show(l))}</div><div class="cell-sub">${clean(l.id)} · ${fmtDate(l.borrowDate)} → ${fmtDate(l.returnedAt || l.dueDate)}</div></div>${loanPill(l)}</button>`).join('')}</div>`;
}
function openDetail(type, id) {
  const r = state[type].find((x) => x.id === id);
  if (!r) { toast('Data tidak ditemukan.', 'error'); return; }
  let body = '', head = '', extra = '';
  if (type === 'books') {
    const pct = r.stock ? Math.round(r.available / r.stock * 100) : 0;
    head = `<div class="detail-hero">${bookThumb(r)}<div><h3>${clean(r.title)}</h3><p>${clean(r.author)}</p>${pill(r.category, 'blue')} ${pill(r.available > 0 ? 'Tersedia' : 'Habis', r.available > 0 ? 'green' : 'red')}</div></div>`;
    body = `<div class="stock-summary"><div><strong>${r.stock}</strong><span>Total</span></div><div><strong>${r.borrowed}</strong><span>Dipinjam</span></div><div><strong>${r.available}</strong><span>Tersedia</span></div></div><div class="progress-track"><div class="progress-bar" style="width:${pct}%"></div></div>`
      + dl([['Kode', clean(r.id)], ['ISBN', clean(r.isbn || '-')], ['Penerbit', clean(r.publisher || '-')], ['Tahun terbit', clean(r.year || '-')], ['Lokasi rak', clean(r.shelf || '-')], ['Diperbarui', fmtDateTime(r.updatedAt)]]);
    extra = `<h4 class="section-title">Riwayat peminjaman</h4>${historyList(state.loans.filter((l) => l.bookId === id), (l) => l.memberName)}`;
  } else if (type === 'members') {
    head = `<div class="detail-hero">${avatar(r.name)}<div><h3>${clean(r.name)}</h3><p>${clean(r.studentId)}</p>${pill(r.status === 'aktif' ? 'Aktif' : 'Nonaktif', r.status === 'aktif' ? 'green' : 'gray')} ${pill(`${r.borrowed} pinjaman aktif`, 'blue')}</div></div>`;
    body = dl([['ID anggota', clean(r.id)], ['Email', r.email ? `<a href="mailto:${clean(r.email)}">${clean(r.email)}</a>` : '-'], ['Telepon', clean(r.phone || '-')], ['Bergabung', fmtDate(r.joinedAt)], ['Diperbarui', fmtDateTime(r.updatedAt)]]);
    extra = `<h4 class="section-title">Riwayat peminjaman</h4>${historyList(state.loans.filter((l) => l.memberId === id), (l) => l.bookTitle)}`;
  } else {
    const steps = [
      ['Dipinjam', fmtDate(r.borrowDate), true],
      ['Jatuh tempo', fmtDate(r.dueDate), r.returnedAt ? r.returnedAt >= r.dueDate : r.status === 'terlambat'],
      ['Dikembalikan', r.returnedAt ? fmtDate(r.returnedAt) : 'Belum', !!r.returnedAt],
    ];
    head = `<div class="detail-hero"><span class="metric-icon">${icon('repeat')}</span><div><h3>${clean(r.id)}</h3><p>${clean(r.memberName)} meminjam <em>${clean(r.bookTitle)}</em></p>${loanPill(r)}${r.daysLate ? ` ${pill(`Terlambat ${r.daysLate} hari`, 'red')}` : ''}</div></div>`;
    body = `<ol class="timeline">${steps.map(([t, d, done]) => `<li class="${done ? 'done' : ''}"><strong>${t}</strong><span>${d}</span></li>`).join('')}</ol>`
      + dl([['Peminjam', `<button class="link-btn" data-detail="members" data-id="${clean(r.memberId)}">${clean(r.memberName)} (${clean(r.memberId)})</button>`], ['Buku', `<button class="link-btn" data-detail="books" data-id="${clean(r.bookId)}">${clean(r.bookTitle)} (${clean(r.bookId)})</button>`], ['Catatan', clean(r.notes || '-')], ['Diperbarui', fmtDateTime(r.updatedAt)]]);
    extra = r.returnedAt ? `<button class="btn btn-secondary btn-block" data-action="undo-return" data-id="${clean(r.id)}">${icon('reset')} Batalkan pengembalian</button>` : `<button class="btn btn-primary btn-block" data-action="return" data-id="${clean(r.id)}">${icon('check')} Tandai sudah dikembalikan</button>`;
  }
  const lend = type === 'books' && r.available > 0 ? `<button class="btn btn-secondary" data-action="new-loan" data-book="${clean(id)}">${icon('repeat')} Pinjamkan</button>` : type === 'members' && r.status === 'aktif' ? `<button class="btn btn-secondary" data-action="new-loan" data-member="${clean(id)}">${icon('repeat')} Pinjamkan buku</button>` : '';
  showModal(`${modalHeader(`Detail ${LABEL[type]}`, `Data ${clean(id)} · GET /api/${type}/${clean(id)}`, 'eye')}<div class="modal-body">${head}${body}${extra}</div><div class="modal-footer split"><button class="btn btn-danger" data-action="delete" data-type="${type}" data-id="${clean(id)}">${icon('trash')} Hapus</button><div class="footer-right">${lend}<button class="btn btn-primary" data-action="edit" data-type="${type}" data-id="${clean(id)}">${icon('edit')} Edit</button></div></div>`, 'wide');
}

/* ------------------------------------------------------------------ */
/* CREATE / UPDATE: form modal                                         */
/* ------------------------------------------------------------------ */
function field(name, label, value = '', o = {}) {
  const req = o.required === false ? '' : 'required';
  const attrs = ['min', 'max', 'minlength', 'maxlength', 'pattern', 'inputmode'].filter((a) => o[a] != null).map((a) => `${a}="${clean(o[a])}"`).join(' ');
  let input;
  if (o.options) input = `<select id="f-${name}" name="${name}" ${req}>${o.options.map((x) => `<option value="${clean(x.value)}" ${String(x.value) === String(value) ? 'selected' : ''} ${x.disabled ? 'disabled' : ''}>${clean(x.label)}</option>`).join('')}</select>`;
  else if (o.textarea) input = `<textarea id="f-${name}" name="${name}" rows="2" placeholder="${clean(o.placeholder || '')}" ${attrs} ${req}>${clean(value)}</textarea>`;
  else input = `<input type="${o.type || 'text'}" id="f-${name}" name="${name}" value="${clean(value)}" placeholder="${clean(o.placeholder || '')}" ${o.list ? `list="${o.list}"` : ''} ${attrs} ${req}>`;
  return `<div class="field${o.full ? ' span2' : ''}"><label for="f-${name}">${clean(label)}${req ? ' <span class="req">*</span>' : ''}</label>${input}${o.hint ? `<small class="field-hint">${clean(o.hint)}</small>` : ''}<small class="field-error" id="err-${name}"></small></div>`;
}

function openForm(type, id = null, preset = {}) {
  const record = id ? state[type].find((x) => x.id === id) : null;
  if (id && !record) { toast('Data tidak ditemukan.', 'error'); return; }
  const isEdit = !!record;
  let body = '', tip = '';
  if (type === 'books') {
    const cats = [...new Set(state.books.map((b) => b.category))].sort();
    body = field('title', 'Judul buku', record?.title || '', { full: true, minlength: 2, maxlength: 150, placeholder: 'Contoh: Pengantar Cloud Computing' })
      + field('author', 'Nama penulis', record?.author || '', { full: true, minlength: 2, maxlength: 100, placeholder: 'Nama penulis' })
      + field('category', 'Kategori', record?.category || '', { minlength: 2, maxlength: 50, placeholder: 'Pilih atau ketik baru', list: 'cat-list' })
      + field('stock', 'Jumlah eksemplar', record?.stock ?? 1, { type: 'number', min: isEdit ? record.borrowed : 0, max: 100000, hint: isEdit && record.borrowed ? `Minimal ${record.borrowed} (sedang dipinjam)` : '' })
      + field('publisher', 'Penerbit', record?.publisher || '', { required: false, maxlength: 100, placeholder: 'Opsional' })
      + field('year', 'Tahun terbit', record?.year || '', { type: 'number', required: false, min: 1000, max: new Date().getFullYear() + 1, placeholder: 'Opsional' })
      + field('isbn', 'ISBN', record?.isbn || '', { required: false, pattern: '[0-9Xx\\-]{10,17}', placeholder: '978xxxxxxxxxx' })
      + field('shelf', 'Lokasi rak', record?.shelf || '', { required: false, maxlength: 20, placeholder: 'Contoh: A-01' })
      + `<datalist id="cat-list">${cats.map((c) => `<option value="${clean(c)}">`).join('')}</datalist>`;
    tip = 'Stok tersedia dihitung otomatis: total eksemplar dikurangi peminjaman yang masih aktif.';
  } else if (type === 'members') {
    body = field('name', 'Nama anggota', record?.name || '', { full: true, minlength: 2, maxlength: 100, placeholder: 'Nama lengkap' })
      + field('studentId', 'NIM / ID anggota', record?.studentId || '', { minlength: 3, maxlength: 30, placeholder: 'Contoh: 2026001010' })
      + field('status', 'Status anggota', record?.status || 'aktif', { options: [{ value: 'aktif', label: 'Aktif' }, { value: 'nonaktif', label: 'Nonaktif', disabled: isEdit && record.borrowed > 0 }], hint: isEdit && record.borrowed > 0 ? 'Masih punya pinjaman aktif' : '' })
      + field('email', 'Email', record?.email || '', { type: 'email', required: false, maxlength: 120, placeholder: 'nama@email.com' })
      + field('phone', 'No. telepon', record?.phone || '', { type: 'tel', required: false, pattern: '[0-9+\\-\\s]{8,20}', inputmode: 'tel', placeholder: '08xxxxxxxxxx' });
    tip = 'NIM harus unik. Hanya anggota berstatus aktif yang dapat meminjam buku.';
  } else {
    const bookOpts = state.books.map((b) => ({ value: b.id, label: `${b.title} — sisa ${b.available}`, disabled: b.available <= 0 && b.id !== record?.bookId }));
    const memOpts = state.members.map((m) => ({ value: m.id, label: `${m.name} (${m.studentId})${m.status === 'nonaktif' ? ' — nonaktif' : ''}`, disabled: m.status !== 'aktif' && m.id !== record?.memberId }));
    if (!state.books.length || !state.members.length) { toast('Tambahkan buku dan anggota terlebih dahulu.', 'error'); return; }
    const bookId = record?.bookId || preset.bookId || bookOpts.find((b) => !b.disabled)?.value || '';
    const memberId = record?.memberId || preset.memberId || memOpts.find((m) => !m.disabled)?.value || '';
    const borrow = record?.borrowDate || todayISO();
    body = field('memberId', 'Peminjam', memberId, { full: true, options: [{ value: '', label: '— Pilih anggota —', disabled: true }, ...memOpts] })
      + field('bookId', 'Buku', bookId, { full: true, options: [{ value: '', label: '— Pilih buku —', disabled: true }, ...bookOpts] })
      + `<div class="span2 loan-preview" id="loan-preview"></div>`
      + field('borrowDate', 'Tanggal pinjam', borrow, { type: 'date' })
      + field('dueDate', 'Jatuh tempo', record?.dueDate || addDays(borrow, 14), { type: 'date', min: borrow })
      + `<div class="span2 chips"><span>Durasi cepat:</span>${[7, 14, 30].map((d) => `<button type="button" class="chip" data-days="${d}">${d} hari</button>`).join('')}</div>`
      + field('notes', 'Catatan', record?.notes || '', { full: true, textarea: true, required: false, maxlength: 200, placeholder: 'Opsional, misal kondisi buku' });
    tip = record?.returnedAt ? 'Transaksi ini sudah dikembalikan. Perubahan hanya untuk koreksi riwayat.' : 'Fitur ini melibatkan 3 entitas: Peminjaman, Anggota, dan Buku. Stok tersedia berkurang otomatis.';
  }
  showModal(`${modalHeader(`${isEdit ? 'Edit' : 'Tambah'} ${LABEL[type]}`, isEdit ? `Perbarui data ${clean(record.id)} · PUT /api/${type}/${clean(record.id)}` : `Isi data lalu klik Simpan · POST /api/${type}`, isEdit ? 'edit' : 'plus')}
    <form class="modal-form" id="entity-form" data-type="${type}" data-id="${isEdit ? clean(id) : ''}" novalidate>
      <div class="form-grid">${body}</div>
      <div class="form-tip">${icon('info')}<span>${clean(tip)}</span></div>
      <div class="form-error" role="alert"></div>
      <div class="modal-footer"><button type="button" class="btn btn-secondary" data-action="close">Batal</button><button class="btn btn-primary" type="submit">${icon('check')} ${isEdit ? 'Simpan Perubahan' : 'Simpan Data'}</button></div>
    </form>`);
  if (type === 'loans') updateLoanPreview();
}

function updateLoanPreview() {
  const box = $('#loan-preview');
  if (!box) return;
  const form = $('#entity-form');
  const b = state.books.find((x) => x.id === form.bookId.value);
  const m = state.members.find((x) => x.id === form.memberId.value);
  const editingId = form.dataset.id;
  const dup = m && b && state.loans.some((l) => !l.returnedAt && l.memberId === m.id && l.bookId === b.id && l.id !== editingId);
  box.innerHTML = `<div class="preview-card">${icon('book')}<div><span>Stok tersedia</span><strong class="${b && b.available <= 0 ? 'text-red' : ''}">${b ? `${b.available} dari ${b.stock}` : '-'}</strong></div></div><div class="preview-card">${icon('users')}<div><span>Pinjaman aktif anggota</span><strong>${m ? `${m.borrowed} buku` : '-'}</strong></div></div>${dup ? `<div class="preview-warn">${icon('alert')} Anggota ini masih meminjam judul yang sama.</div>` : ''}`;
  form.dueDate.min = form.borrowDate.value;
}

const FIELD_LABELS = { title: 'Judul', author: 'Penulis', category: 'Kategori', stock: 'Jumlah eksemplar', year: 'Tahun terbit', isbn: 'ISBN', name: 'Nama', studentId: 'NIM', email: 'Email', phone: 'Telepon', memberId: 'Peminjam', bookId: 'Buku', borrowDate: 'Tanggal pinjam', dueDate: 'Jatuh tempo' };
function validateField(el) {
  const v = el.validity;
  const label = FIELD_LABELS[el.name] || 'Kolom ini';
  let msg = '';
  if (v.valueMissing) msg = `${label} wajib diisi.`;
  else if (v.tooShort) msg = `${label} minimal ${el.minLength} karakter.`;
  else if (v.rangeUnderflow) msg = `${label} minimal ${el.min}.`;
  else if (v.rangeOverflow) msg = `${label} maksimal ${el.max}.`;
  else if (v.typeMismatch) msg = `Format ${label.toLowerCase()} tidak valid.`;
  else if (v.patternMismatch) msg = el.name === 'isbn' ? 'ISBN berisi 10–17 angka/tanda hubung.' : `Format ${label.toLowerCase()} tidak valid.`;
  else if (v.badInput || v.stepMismatch) msg = `${label} harus berupa bilangan bulat.`;
  el.closest('.field')?.classList.toggle('invalid', !!msg);
  const err = $(`#err-${el.name}`);
  if (err) err.textContent = msg;
  return !msg;
}

async function submitForm(e) {
  e.preventDefault();
  const form = e.target;
  const { type, id } = form.dataset;
  const fields = $$('input[name], select[name], textarea[name]', form);
  const ok = fields.map(validateField).every(Boolean);
  if (!ok) { fields.find((f) => f.closest('.field')?.classList.contains('invalid'))?.focus(); return; }
  const data = Object.fromEntries(new FormData(form).entries());
  if (type === 'books') { data.stock = Number(data.stock); data.year = data.year ? Number(data.year) : ''; }
  const btn = $('button[type="submit"]', form);
  const original = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Menyimpan…';
  $('.form-error', form).classList.remove('show');
  try {
    const res = await api(`/api/${type}${id ? `/${encodeURIComponent(id)}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) });
    closeModal();
    await refresh();
    toast(id ? `${LABEL[type]} ${id} berhasil diperbarui.` : `${LABEL[type]} baru (${res.data.id}) berhasil ditambahkan.`);
    flashRow(res.data.id);
  } catch (err) {
    const box = $('.form-error', form);
    box.innerHTML = `${icon('alert')} ${clean(err.message)}`; box.classList.add('show');
    btn.disabled = false; btn.innerHTML = original;
  }
}
function flashRow(id) {
  const row = $(`tr[data-id="${CSS.escape(id)}"]`);
  if (row) { row.classList.add('flash'); row.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}

/* ------------------------------------------------------------------ */
/* DELETE & aksi transaksi                                             */
/* ------------------------------------------------------------------ */
async function deleteEntity(type, id) {
  const r = state[type].find((x) => x.id === id);
  const name = type === 'books' ? r?.title : type === 'members' ? r?.name : `${r?.memberName} — ${r?.bookTitle}`;
  const related = type === 'loans' ? 0 : state.loans.filter((l) => (type === 'books' ? l.bookId : l.memberId) === id).length;
  if (related) {
    await confirmDialog({ title: `${LABEL[type]} tidak bisa dihapus`, message: `<strong>${clean(name)}</strong> masih memiliki <strong>${related} riwayat transaksi</strong>. Hapus transaksinya terlebih dahulu di menu Peminjaman.`, confirmText: 'Mengerti', ico: 'info' });
    return;
  }
  const yes = await confirmDialog({ title: `Hapus ${LABEL[type].toLowerCase()}?`, message: `Data <strong>${clean(id)}</strong> — ${clean(name)} akan dihapus. Tindakan ini tidak dapat dibatalkan.`, confirmText: 'Ya, hapus', danger: true, ico: 'trash' });
  if (!yes) return;
  try { await api(`/api/${type}/${encodeURIComponent(id)}`, { method: 'DELETE' }); closeModal(); await refresh(); toast(`${LABEL[type]} ${id} berhasil dihapus.`); }
  catch (err) { closeModal(); toast(err.message, 'error'); }
}
async function returnLoan(id) {
  const l = state.loans.find((x) => x.id === id);
  const yes = await confirmDialog({ title: 'Konfirmasi pengembalian', message: `<strong>${clean(l?.memberName)}</strong> mengembalikan <em>${clean(l?.bookTitle)}</em> hari ini (${fmtDate(todayISO())})?${l?.status === 'terlambat' ? `<br><span class="text-red">Terlambat ${l.daysLate} hari.</span>` : ''}`, confirmText: 'Ya, kembalikan', ico: 'check' });
  if (!yes) return;
  try { await api(`/api/loans/${encodeURIComponent(id)}/return`, { method: 'POST' }); closeModal(); await refresh(); toast('Buku dikembalikan. Stok tersedia diperbarui.'); flashRow(id); }
  catch (err) { closeModal(); toast(err.message, 'error'); }
}
async function undoReturn(id) {
  const yes = await confirmDialog({ title: 'Batalkan pengembalian?', message: `Transaksi <strong>${clean(id)}</strong> akan kembali berstatus dipinjam dan stok buku berkurang satu.`, confirmText: 'Ya, batalkan', ico: 'reset' });
  if (!yes) return;
  try { await api(`/api/loans/${encodeURIComponent(id)}/undo-return`, { method: 'POST' }); closeModal(); await refresh(); toast('Pengembalian dibatalkan.'); }
  catch (err) { closeModal(); toast(err.message, 'error'); }
}
async function resetDemo() {
  const yes = await confirmDialog({ title: 'Reset data contoh?', message: 'Semua perubahan akan dibuang dan data kembali ke kondisi awal.', confirmText: 'Reset', danger: true, ico: 'reset' });
  if (!yes) return;
  try {
    await api('/api/reset', { method: 'POST' }); closeModal();
    state.view = { books: freshView('title'), members: freshView('name'), loans: { ...freshView('id'), sort: { key: 'id', dir: 'desc' } } };
    await refresh(); toast('Data contoh berhasil dipulihkan.');
  } catch (err) { closeModal(); toast(err.message, 'error'); }
}

/* ------------------------------------------------------------------ */
/* Event listeners                                                     */
/* ------------------------------------------------------------------ */
document.addEventListener('click', async (e) => {
  const t = e.target;
  if (t.closest('#mobile-toggle')) { toggleSidebar(!$('#sidebar').classList.contains('show')); return; }
  if (t.closest('#sidebar-overlay')) { toggleSidebar(false); return; }
  if (t.closest('#reset-demo')) { await resetDemo(); return; }
  if (t.closest('#logout-button')) { await logout(); return; }
  if (t.dataset?.backdrop === 'true') { closeModal(); return; }

  const sortTh = t.closest('th.sortable');
  if (sortTh) {
    const v = state.view[state.page];
    v.sort = { key: sortTh.dataset.sort, dir: v.sort.key === sortTh.dataset.sort && v.sort.dir === 'asc' ? 'desc' : 'asc' };
    renderTable(); return;
  }
  const pg = t.closest('[data-goto]');
  if (pg) { state.view[state.page].page = Number(pg.dataset.goto); renderTable(); $('.list-panel')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  const chip = t.closest('.chip[data-days]');
  if (chip) { const f = $('#entity-form'); f.dueDate.value = addDays(f.borrowDate.value || todayISO(), Number(chip.dataset.days)); validateField(f.dueDate); return; }

  const node = t.closest('[data-action]');
  if (node) {
    const { action, type, id } = node.dataset;
    switch (action) {
      case 'navigate': setPage(node.dataset.page); break;
      case 'new': openForm(type); break;
      case 'new-loan': openForm('loans', null, { bookId: node.dataset.book, memberId: node.dataset.member }); break;
      case 'view': openDetail(type, id); break;
      case 'edit': openForm(type, id); break;
      case 'delete': await deleteEntity(type, id); break;
      case 'return': await returnLoan(id); break;
      case 'undo-return': await undoReturn(id); break;
      case 'export': exportCSV(); break;
      case 'clear-filter': { const v = state.view[state.page]; Object.assign(v, { q: '', filter: 'all', filter2: 'all', page: 1 }); render(); break; }
      case 'goto-overdue': state.view.loans.filter = 'terlambat'; state.view.loans.page = 1; setPage('loans'); break;
      case 'confirm-yes': { const r = confirmResolver; confirmResolver = null; closeModal(); r?.(true); break; }
      case 'close': closeModal(); break;
    }
    return;
  }
  const nav = t.closest('.nav-link[data-page]');
  if (nav) { setPage(nav.dataset.page); return; }
  const detail = t.closest('[data-detail]');
  if (detail && !t.closest('a')) openDetail(detail.dataset.detail, detail.dataset.id);
});

document.addEventListener('submit', (e) => { if (e.target.matches('#entity-form')) submitForm(e); });

let searchTimer;
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'search-input') {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { const v = state.view[state.page]; v.q = t.value; v.page = 1; renderTable(); }, 120);
  } else if (t.closest('#entity-form') && t.name) {
    if (t.closest('.field')?.classList.contains('invalid')) validateField(t);
  }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.filter) { const v = state.view[state.page]; v[t.dataset.filter] = t.value; v.page = 1; renderTable(); return; }
  if (t.closest('#entity-form')) {
    validateField(t);
    if (['bookId', 'memberId', 'borrowDate'].includes(t.name)) updateLoanPreview();
  }
});
document.addEventListener('focusout', (e) => { if (e.target.closest?.('#entity-form') && e.target.name && e.target.value) validateField(e.target); });

document.addEventListener('keydown', (e) => {
  const modalOpen = !!$('#modal-root').innerHTML;
  if (e.key === 'Escape') { if (modalOpen) closeModal(); else toggleSidebar(false); return; }
  if (modalOpen && e.key === 'Tab') {
    const focusables = $$('#modal-root button:not([disabled]), #modal-root input, #modal-root select, #modal-root textarea, #modal-root a[href]');
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    return;
  }
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  if (modalOpen || typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '/' && $('#search-input')) { e.preventDefault(); $('#search-input').focus(); }
  else if (e.key.toLowerCase() === 'n' && ['books','members','loans'].includes(state.page)) { e.preventDefault(); openForm(state.page); }
});
window.addEventListener('hashchange', () => { const p = location.hash.slice(1); if (p !== state.page) setPage(p); });

async function logout() {
  const button = $('#logout-button');
  button.disabled = true;
  try {
    const res = await window.libraFetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    if (!res.ok) throw new Error('Gagal mengakhiri sesi.');
    location.replace('/login.html?logout=1');
  } catch (err) {
    button.disabled = false;
    toast(err.message, 'error');
  }
}

async function startDashboard() {
  // Proteksi halaman sudah dilakukan server. Ini menjaga UI tetap sinkron.
  const res = await window.libraFetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
  if (res.status === 401) { location.replace('/login.html?login_required=1'); return; }
  if (!res.ok) throw new Error('Gagal memeriksa sesi login.');
  const body = await res.json();
  const user = body.data;
  $('#user-avatar').textContent = String(user.name || 'US').trim().split(/\s+/).slice(0, 2).map(v => v[0]).join('').toUpperCase();
  $('#signed-in-name').textContent = user.name;
  $('#user-avatar').title = user.email;
  await refresh();
}
state.page = pages[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
render();
startDashboard().catch((err) => {
  state.loading = false;
  $('#page-content').innerHTML = `<div class="error-panel">${icon('alert')}<div><strong>Gagal mengambil data dari server.</strong><p>${clean(err.message)}</p><button class="btn btn-secondary" type="button" onclick="location.reload()">Coba lagi</button></div></div>`;
});
