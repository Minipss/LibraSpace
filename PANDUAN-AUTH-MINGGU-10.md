# LibraSpace — Panduan Tugas Minggu 10

## Menjalankan tanpa file BAT
1. Ekstrak ZIP.
2. Buka folder `Perpustakaan_Digital_AWS`, klik bilah alamat File Explorer, ketik `cmd`, Enter.
3. Ketik `node server.js` (Node.js 18+).
4. Buka `http://localhost:3000` → halaman Login.
5. Klik **Register**, isi nama, NIM/ID, email dan password (minimal 8 karakter, huruf dan angka).
6. Setelah berhasil, login memakai email dan password terdaftar.
7. Dashboard, Koleksi Buku, Data Anggota dan Peminjaman kini dapat dipakai. Klik **Keluar** untuk mengakhiri sesi.

## Bukti HTTP untuk dosen
- Chrome → F12 → Network → Fetch/XHR.
- Register: `POST /api/auth/register` → status **201 Created**.
- Login: `POST /api/auth/login` → **200 OK**.
- Identitas aktif: `GET /api/auth/me` → **200 OK**.
- Data buku: `GET /api/books` → **200 OK** jika sudah login.
- Tanpa login: `GET /api/books` → **401 Unauthorized**; `GET /index.html` → **302 Redirect** ke Login.
- Logout: `POST /api/auth/logout` → **200 OK**.

## File penting
- `public/login.html`, `public/register.html`, `public/index.html`: tampilan frontend.
- `public/auth.js`, `public/app.js`: JavaScript dan `fetch()` HTTP.
- `server.js`: API backend dan middleware autentikasi.
- `auth-store.js`: hash password, berkas akun, dan sesi.
- `data/accounts.json`: dibuat otomatis setelah registrasi; jangan unggah ke GitHub.

## Penting
Data koleksi/buku/peminjaman masih contoh dalam memori. Data akun disimpan lokal pada disk (hash scrypt). Sesi tidak bertahan setelah server direstart. Ini contoh untuk pembelajaran, bukan sistem autentikasi produksi, dan belum ada pembagian peran pengguna.
