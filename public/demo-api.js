/* Static demo adapter; real backend remains available locally. */
(() => { 'use strict';
const nativeFetch=window.fetch.bind(window);
const config = window.LIBRA_CONFIG;
if (!config || !['api', 'demo'].includes(config.dataMode)) throw new Error('Konfigurasi frontend tidak valid. Jalankan npm run build atau npm start.');
// Explicit deployment configuration: never fall back to demo if the real API fails.
const backend = Promise.resolve(config.dataMode === 'api');
document.documentElement.dataset.environment = config.environment;
document.documentElement.dataset.dataMode = config.dataMode;
const response=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
function todayISO() {
  const d = new Date();
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function addDays(iso, num) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + num);
  return d.toISOString().slice(0, 10);
}

const SEED = () => {
  const today = todayISO();
  return {
    books: [
      { id: 'BK-001', title: 'Dasar-Dasar Cloud Computing', author: 'Tim Pustaka Informatika', category: 'Teknologi', publisher: 'Pustaka Informatika', year: 2023, shelf: 'A-01', isbn: '9780000000011', stock: 8 },
      { id: 'BK-002', title: 'Pemrograman Web Modern', author: 'Nadia Pratama', category: 'Pemrograman', publisher: 'Graha Ilmu Digital', year: 2024, shelf: 'B-03', isbn: '9780000000028', stock: 5 },
      { id: 'BK-003', title: 'Basis Data dan Sistem Informasi', author: 'Rizky Saputra', category: 'Teknologi', publisher: 'Media Kampus', year: 2022, shelf: 'A-04', isbn: '9780000000035', stock: 6 },
      { id: 'BK-004', title: 'Jaringan Komputer', author: 'Dimas Nugroho', category: 'Jaringan', publisher: 'Nusantara Press', year: 2021, shelf: 'C-02', isbn: '9780000000042', stock: 4 },
      { id: 'BK-005', title: 'Algoritma dan Struktur Data', author: 'Siti Rahmawati', category: 'Pemrograman', publisher: 'Graha Ilmu Digital', year: 2023, shelf: 'B-01', isbn: '9780000000059', stock: 7 },
      { id: 'BK-006', title: 'Pengantar Keamanan Siber', author: 'Alif Hidayat', category: 'Keamanan', publisher: 'Nusantara Press', year: 2025, shelf: 'D-01', isbn: '9780000000066', stock: 3 },
      { id: 'BK-007', title: 'Sistem Terdistribusi', author: 'Fajar Kurniawan', category: 'Teknologi', publisher: 'Media Kampus', year: 2024, shelf: 'A-02', isbn: '9780000000073', stock: 2 },
      { id: 'BK-008', title: 'Desain Antarmuka Pengguna', author: 'Larasati Wibowo', category: 'Desain', publisher: 'Studio Aksara', year: 2022, shelf: 'E-01', isbn: '9780000000080', stock: 4 },
    ],
    members: [
      { id: 'AG-001', name: 'Budi Santoso', studentId: '2026001001', email: 'budi@example.com', phone: '081234560001', status: 'aktif', joinedAt: addDays(today, -120) },
      { id: 'AG-002', name: 'Citra Maharani', studentId: '2026001002', email: 'citra@example.com', phone: '081234560002', status: 'aktif', joinedAt: addDays(today, -95) },
      { id: 'AG-003', name: 'Dina Amelia', studentId: '2026001003', email: 'dina@example.com', phone: '081234560003', status: 'aktif', joinedAt: addDays(today, -60) },
      { id: 'AG-004', name: 'Eka Pratama', studentId: '2026001004', email: 'eka@example.com', phone: '081234560004', status: 'nonaktif', joinedAt: addDays(today, -200) },
      { id: 'AG-005', name: 'Fauzan Ramadhan', studentId: '2026001005', email: 'fauzan@example.com', phone: '081234560005', status: 'aktif', joinedAt: addDays(today, -30) },
    ],
    loans: [
      { id: 'PJ-001', memberId: 'AG-001', bookId: 'BK-001', borrowDate: addDays(today, -3), dueDate: addDays(today, 11), returnedAt: null, notes: '' },
      { id: 'PJ-002', memberId: 'AG-002', bookId: 'BK-002', borrowDate: addDays(today, -6), dueDate: addDays(today, 8), returnedAt: null, notes: '' },
      { id: 'PJ-003', memberId: 'AG-003', bookId: 'BK-004', borrowDate: addDays(today, -20), dueDate: addDays(today, -6), returnedAt: addDays(today, -7), notes: 'Kondisi buku baik' },
      { id: 'PJ-004', memberId: 'AG-005', bookId: 'BK-006', borrowDate: addDays(today, -18), dueDate: addDays(today, -4), returnedAt: null, notes: 'Sudah diingatkan via email' },
      { id: 'PJ-005', memberId: 'AG-001', bookId: 'BK-007', borrowDate: addDays(today, -12), dueDate: addDays(today, 2), returnedAt: null, notes: '' },
    ],
  };
};
function withTimestamps(data) {
  const now = new Date().toISOString();
  for (const key of Object.keys(data)) data[key] = data[key].map((r) => ({ ...r, createdAt: now, updatedAt: now }));
  return data;
}
let db = withTimestamps(SEED()); try { const saved = JSON.parse(localStorage.getItem('libra12-db')); if(saved && Array.isArray(saved.books) && Array.isArray(saved.members) && Array.isArray(saved.loans)) db=saved; } catch {}

// ID berikutnya dihitung dari ID terbesar yang ada, sehingga tidak pernah bentrok.
function nextId(type) {
  const prefixes = { books: 'BK', members: 'AG', loans: 'PJ' };
  const max = db[type].reduce((m, r) => Math.max(m, Number(String(r.id).split('-')[1]) || 0), 0);
  return `${prefixes[type]}-${String(max + 1).padStart(3, '0')}`;
}
function findBook(id) { return db.books.find((x) => x.id === id); }
function findMember(id) { return db.members.find((x) => x.id === id); }
function activeLoanCount(bookId, excludeLoanId = null) {
  return db.loans.filter((l) => !l.returnedAt && l.bookId === bookId && l.id !== excludeLoanId).length;
}
function bookWithStock(b) {
  const borrowed = activeLoanCount(b.id);
  return { ...b, borrowed, available: Math.max(0, b.stock - borrowed) };
}
function memberWithLoans(m) {
  return { ...m, borrowed: db.loans.filter((l) => !l.returnedAt && l.memberId === m.id).length };
}
function daysBetween(a, b) {
  return Math.round((new Date(`${b}T12:00:00Z`) - new Date(`${a}T12:00:00Z`)) / 86400000);
}
function loanWithInfo(l) {
  const today = todayISO();
  const status = l.returnedAt ? 'dikembalikan' : (l.dueDate < today ? 'terlambat' : 'dipinjam');
  return {
    ...l, bookTitle: findBook(l.bookId)?.title || '(buku terhapus)',
    memberName: findMember(l.memberId)?.name || '(anggota terhapus)',
    status,
    daysLate: status === 'terlambat' ? daysBetween(l.dueDate, today) : (l.returnedAt && l.returnedAt > l.dueDate ? daysBetween(l.dueDate, l.returnedAt) : 0),
    daysLeft: l.returnedAt ? null : daysBetween(today, l.dueDate),
  };
}
function stats() {
  return {
    titles: db.books.length,
    copies: db.books.reduce((s, b) => s + b.stock, 0),
    available: db.books.reduce((s, b) => s + Math.max(0, b.stock - activeLoanCount(b.id)), 0),
    members: db.members.length,
    activeMembers: db.members.filter((m) => m.status === 'aktif').length,
    activeLoans: db.loans.filter((l) => !l.returnedAt).length,
    overdue: db.loans.filter((l) => !l.returnedAt && l.dueDate < todayISO()).length,
    returned: db.loans.filter((l) => l.returnedAt).length,
    dueSoon: db.loans.filter((l) => !l.returnedAt && l.dueDate >= todayISO() && daysBetween(todayISO(), l.dueDate) <= 3).length,
    totalLoans: db.loans.length,
    categories: Object.entries(db.books.reduce((acc, b) => { acc[b.category] = (acc[b.category] || 0) + b.stock; return acc; }, {}))
      .map(([name, copies]) => ({ name, copies })).sort((a, b) => b.copies - a.copies),
  };
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function ensure(condition, message, status = 400) {
  if (!condition) throw new HttpError(status, message);
}
function stringValue(value, label, min = 1, max = 150) {
  ensure(typeof value === 'string', `${label} wajib diisi.`);
  const v = value.trim();
  ensure(v.length >= min && v.length <= max, `${label} harus berisi ${min}-${max} karakter.`);
  return v;
}
function optionalString(value, label, max = 100) {
  if (value == null || value === '') return '';
  return stringValue(value, label, 1, max);
}
function validDate(date, label) {
  ensure(typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date), `${label} harus berformat YYYY-MM-DD.`);
  const d = new Date(`${date}T00:00:00Z`);
  ensure(!Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date, `${label} tidak valid.`);
  return date;
}
function validateBook(payload, id = null) {
  const title = stringValue(payload.title, 'Judul buku', 2, 150);
  const author = stringValue(payload.author, 'Nama penulis', 2, 100);
  const category = stringValue(payload.category, 'Kategori', 2, 50);
  const isbn = optionalString(payload.isbn, 'ISBN', 30);
  const publisher = optionalString(payload.publisher, 'Penerbit', 100);
  const shelf = optionalString(payload.shelf, 'Lokasi rak', 20);
  let year = null;
  if (payload.year != null && payload.year !== '') {
    year = Number(payload.year);
    ensure(Number.isInteger(year) && year >= 1000 && year <= new Date().getFullYear() + 1, 'Tahun terbit tidak valid.');
  }
  ensure(!isbn || /^[0-9Xx-]{10,17}$/.test(isbn), 'ISBN hanya boleh berisi angka, tanda hubung, atau X (10-17 karakter).');
  const stock = Number(payload.stock);
  ensure(Number.isInteger(stock) && stock >= 0 && stock <= 100000, 'Stok harus berupa bilangan bulat 0-100000.');
  ensure(!isbn || !db.books.some((b) => b.isbn === isbn && b.id !== id), 'ISBN sudah digunakan oleh buku lain.', 409);
  if (id) ensure(stock >= activeLoanCount(id), 'Stok tidak boleh lebih kecil dari jumlah buku yang sedang dipinjam.', 409);
  return { title, author, category, publisher, year, shelf, isbn, stock };
}
function validateMember(payload, id = null) {
  const name = stringValue(payload.name, 'Nama anggota', 2, 100);
  const studentId = stringValue(payload.studentId, 'NIM / ID anggota', 3, 30);
  const email = optionalString(payload.email, 'Email', 120);
  const phone = optionalString(payload.phone, 'Nomor telepon', 30);
  const status = payload.status;
  ensure(['aktif', 'nonaktif'].includes(status), 'Status anggota harus aktif atau nonaktif.');
  ensure(!email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Format email tidak valid.');
  ensure(!phone || /^[0-9+\-\s]{8,20}$/.test(phone), 'Nomor telepon hanya boleh berisi angka (8-20 digit).');
  ensure(!db.members.some((m) => m.studentId === studentId && m.id !== id), 'NIM / ID anggota sudah digunakan.', 409);
  if (status === 'nonaktif' && id) {
    ensure(!db.loans.some((l) => !l.returnedAt && l.memberId === id), 'Anggota dengan peminjaman aktif tidak dapat dinonaktifkan.', 409);
  }
  return { name, studentId, email, phone, status };
}
function validateLoan(payload, currentLoan = null) {
  const memberId = stringValue(payload.memberId, 'Anggota', 1, 50);
  const bookId = stringValue(payload.bookId, 'Buku', 1, 50);
  const borrowDate = validDate(payload.borrowDate, 'Tanggal peminjaman');
  const dueDate = validDate(payload.dueDate, 'Tanggal jatuh tempo');
  const notes = optionalString(payload.notes, 'Catatan', 200);
  ensure(dueDate >= borrowDate, 'Tanggal jatuh tempo harus sama atau setelah tanggal peminjaman.');
  const book = findBook(bookId), member = findMember(memberId);
  ensure(book, 'Buku tidak ditemukan.', 404);
  ensure(member, 'Anggota tidak ditemukan.', 404);
  ensure(member.status === 'aktif' || (currentLoan && currentLoan.returnedAt), 'Peminjaman hanya dapat diberikan kepada anggota aktif.', 409);
  if (!currentLoan || !currentLoan.returnedAt) {
    ensure(activeLoanCount(bookId, currentLoan?.id) < book.stock, 'Stok buku sudah habis. Pilih buku lain.', 409);
    ensure(!db.loans.some((l) => !l.returnedAt && l.bookId === bookId && l.memberId === memberId && l.id !== currentLoan?.id), 'Anggota ini masih meminjam judul buku tersebut.', 409);
  }
  return { memberId, bookId, borrowDate, dueDate, notes };
}


function json(res,status,data){localStorage.setItem('libra12-db',JSON.stringify(db));return response(status,data);}
async function demo(url,options={}){
 const pathname=new URL(url,location.origin).pathname, method=(options.method||'GET').toUpperCase(),parts=pathname.split('/').filter(Boolean),res=null;
 try{const payload=options.body?JSON.parse(options.body):{};
 if(pathname==='/api/auth/me')return response(200,{ok:true,data:{name:'Pengunjung Demo',email:'demo@example.com'}});
 if(pathname==='/api/auth/logout')return response(200,{ok:true});
 if(pathname==='/api/auth/login'||pathname==='/api/auth/register')return response(200,{ok:true,message:'Simulasi berhasil. Tidak ada password disimpan.'});
  if (pathname === '/api/stats' && method === 'GET') return json(res, 200, { ok: true, data: stats() });
  if (pathname === '/api/reset' && method === 'POST') {
    db = withTimestamps(SEED());
    return json(res, 200, { ok: true, message: 'Data contoh berhasil dipulihkan.' });
  }
  const type = parts[1], id = parts[2], action = parts[3];
  ensure(['books', 'members', 'loans'].includes(type) && parts[0] === 'api' && parts.length <= 4, 'Endpoint tidak ditemukan.', 404);
  const coll = db[type];
  const existing = id && coll.find((record) => record.id === id);
  if (id && !existing) throw new HttpError(404, 'Data dengan ID tersebut tidak ditemukan.');

  if (method === 'GET' && !id) {
    const list = type === 'books' ? coll.map(bookWithStock) : type === 'members' ? coll.map(memberWithLoans) : coll.map(loanWithInfo).reverse();
    return json(res, 200, { ok: true, data: list });
  }
  if (method === 'GET' && id && !action) {
    const record = type === 'books' ? bookWithStock(existing) : type === 'members' ? memberWithLoans(existing) : loanWithInfo(existing);
    return json(res, 200, { ok: true, data: record });
  }
  if (method === 'POST' && type === 'loans' && id && action === 'return') {
    ensure(!existing.returnedAt, 'Buku ini sudah dikembalikan.', 409);
    existing.returnedAt = todayISO();
    existing.updatedAt = new Date().toISOString();
    return json(res, 200, { ok: true, data: loanWithInfo(existing), message: 'Buku berhasil dikembalikan. Stok tersedia diperbarui.' });
  }
  if (method === 'POST' && type === 'loans' && id && action === 'undo-return') {
    ensure(existing.returnedAt, 'Transaksi ini belum dikembalikan.', 409);
    const book = findBook(existing.bookId);
    ensure(book, 'Buku pada transaksi ini sudah tidak ada.', 409);
    ensure(activeLoanCount(book.id) < book.stock, 'Stok buku sudah habis, pengembalian tidak dapat dibatalkan.', 409);
    ensure(!db.loans.some((l) => !l.returnedAt && l.bookId === existing.bookId && l.memberId === existing.memberId), 'Anggota ini sedang meminjam judul yang sama di transaksi lain.', 409);
    existing.returnedAt = null;
    existing.updatedAt = new Date().toISOString();
    return json(res, 200, { ok: true, data: loanWithInfo(existing), message: 'Pengembalian dibatalkan. Transaksi kembali aktif.' });
  }
  if (method === 'POST' && !id) {
    let record;
    const now = new Date().toISOString();
    if (type === 'books') record = { id: nextId(type), ...validateBook(payload), createdAt: now, updatedAt: now };
    else if (type === 'members') record = { id: nextId(type), ...validateMember(payload), joinedAt: todayISO(), createdAt: now, updatedAt: now };
    else record = { id: nextId(type), ...validateLoan(payload), returnedAt: null, createdAt: now, updatedAt: now };
    coll.push(record);
    return json(res, 201, { ok: true, data: record, message: 'Data berhasil ditambahkan.' });
  }
  if (method === 'PUT' && id && !action) {
    const updates = type === 'books' ? validateBook(payload, id) : type === 'members' ? validateMember(payload, id) : validateLoan(payload, existing);
    Object.assign(existing, updates, { updatedAt: new Date().toISOString() });
    return json(res, 200, { ok: true, data: existing, message: 'Perubahan berhasil disimpan.' });
  }
  if (method === 'DELETE' && id && !action) {
    if (type === 'books') ensure(!db.loans.some((l) => l.bookId === id), 'Buku memiliki riwayat transaksi. Hapus transaksinya terlebih dahulu.', 409);
    if (type === 'members') ensure(!db.loans.some((l) => l.memberId === id), 'Anggota memiliki riwayat transaksi. Hapus transaksinya terlebih dahulu.', 409);
    coll.splice(coll.findIndex((x) => x.id === id), 1);
    return json(res, 200, { ok: true, message: 'Data berhasil dihapus.' });
  }
  throw new HttpError(404,'Endpoint tidak ditemukan.');

 }catch(e){return response(e.status||500,{ok:false,error:e.message||'Kesalahan demo.'});}
}
window.libraFetch=async(url,options={})=>(await backend)?nativeFetch(url,options):demo(url,options);
backend.then(active=>{if(active)return;
 const badge=document.querySelector('.live-badge');if(badge){badge.title='Data contoh di browser';badge.innerHTML='<span></span> Demo Front-end';}
 const info=document.querySelector('.sidebar-info');if(info){info.querySelector('p').innerHTML='Front-end statis<br>Data contoh di browser';info.querySelector('.online-dot').textContent='Mode demo aktif';}
 const d=document.querySelector('.disclaimer');if(d)d.innerHTML='<strong>Mode demo:</strong> formulir hanya simulasi, bukan autentikasi nyata. Gunakan data dan password contoh; password tidak disimpan.';
 const lead=document.querySelector('.auth-center .lead');if(lead)lead.textContent='Gunakan data contoh untuk mencoba tampilan aplikasi. Tidak diperlukan akun nyata.';
 const opt=document.querySelector('.row-options > span');if(opt)opt.textContent='Simulasi front-end';
 const link=document.querySelector('.demo-entry');if(link)link.hidden=false;
});
})();
