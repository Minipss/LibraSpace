# LibraSpace Studio - Twelve-Factor Final

Versi terbaru menerapkan Codebase, Dependencies, dan Development Configuration untuk front-end dan back-end. Ikuti **[PANDUAN-TWELVE-FACTOR.md](PANDUAN-TWELVE-FACTOR.md)** untuk instalasi, pengujian, konfigurasi, GitHub, dan Vercel. Node.js >=22.9.0 diperlukan untuk scripts npm. Jalankan `npm ci`, `npm test`, lalu `npm start`. Panduan historis di bawah menggambarkan versi sebelumnya; jika berbeda, gunakan panduan Twelve-Factor.

---

# LIBRASPACE - PEMBARUAN AUTHENTIKASI MINGGU 10

**Perubahan pada paket ini:** URL utama mengarahkan ke Login sebelum masuk. Register membuat akun pada backend Node.js dan menyimpannya sebagai hash scrypt pada berkas JSON lokal. Login memvalidasi password, memberi cookie sesi, dan Dashboard beserta endpoint data hanya bisa diakses selama sesi berlaku. Folder `public/wireframes` tetap tersedia sebagai rancangan statis tugas.

Jalankan tanpa file `.bat`: buka CMD di folder yang berisi `server.js`, ketik `node server.js`, lalu buka `http://localhost:3000/`. Jika server versi sebelumnya sedang berjalan, tekan `Ctrl+C` dahulu.

**PENTING:** Ini implementasi autentikasi backend untuk praktikum, bukan sistem siap-produksi. Berkas akun disimpan di disk lokal. Jangan gunakan password penting. Lihat `PANDUAN-AUTH-MINGGU-10.md`.

---

# LibraSpace — Aplikasi Peminjaman Buku Perpustakaan

Aplikasi web untuk **Tugas 9: Dasar Komputasi Awan dan Terdistribusi**. Dibuat dengan frontend HTML/CSS/JavaScript dan backend **Node.js REST API**, tanpa database dan tanpa library tambahan. Ketiga entitas menyediakan operasi **CRUD**.

## Cara menjalankan di Windows

1. **Ekstrak** file ZIP ke folder (misalnya `Desktop/Perpustakaan_Digital_AWS`).
2. Instal **Node.js LTS** dari https://nodejs.org/ jika belum terinstal.
3. Klik dua kali file **`MULAI-WINDOWS.bat`**. Tunggu server menampilkan alamatnya.
4. Jika browser belum otomatis terbuka, kunjungi **http://localhost:3000**.
5. **Jangan tutup jendela Command Prompt** selama menggunakan aplikasinya. Tekan **Ctrl+C** untuk berhenti.

## Cara menjalankan melalui terminal (Windows / macOS / Linux)

Di folder hasil ekstrak, ketik:

```bash
node server.js
```

atau

```bash
npm start
```

Buka http://localhost:3000. **Tidak perlu `npm install`** karena semua modul backend adalah modul bawaan Node.js.

## Apa yang baru di versi 2.0

**CRUD lengkap dan mudah dibuktikan:**

| Operasi | Di aplikasi | Endpoint |
| --- | --- | --- |
| **Create** | Tombol *Tambah Buku / Tambah Anggota / Peminjaman Baru* → formulir dengan validasi per kolom | `POST /api/:entitas` |
| **Read** | Tabel dengan pencarian, filter, sorting (klik judul kolom), paginasi, ekspor CSV; **modal Detail** (ikon mata atau klik baris) berisi data lengkap + riwayat peminjaman | `GET /api/:entitas` dan `GET /api/:entitas/:id` |
| **Update** | Tombol *Edit* (di tabel atau di modal Detail) → formulir terisi data lama | `PUT /api/:entitas/:id` |
| **Delete** | Tombol *Hapus* → dialog konfirmasi (bukan `alert` bawaan browser); penghapusan yang melanggar aturan langsung dijelaskan | `DELETE /api/:entitas/:id` |

Setiap modal menampilkan endpoint REST yang dipakai, sehingga screenshot langsung menunjukkan hubungan frontend dan backend.

**Peningkatan lain:**
- Dashboard: peringatan peminjaman terlambat, persentase stok, grafik eksemplar per kategori, daftar *segera jatuh tempo*.
- Buku punya kolom baru: penerbit, tahun terbit, lokasi rak (ISBN divalidasi).
- Peminjaman punya kolom *catatan*, tombol durasi cepat (7/14/30 hari), pratinjau stok dan jumlah pinjaman anggota, serta hitungan *hari lagi / terlambat X hari*.
- **Batalkan pengembalian** dari modal Detail transaksi (`POST /api/loans/:id/undo-return`).
- Tombol *Pinjamkan* langsung dari detail buku/anggota.
- Tampilan HP: sidebar geser dengan overlay, tabel berubah menjadi kartu.
- Alamat halaman ikut berubah (`#books`, `#members`, `#loans`) sehingga *refresh* tetap di halaman yang sama.
- Pintasan keyboard: `/` cari, `N` tambah data, `Esc` tutup dialog.
- Setiap data mencatat `createdAt` / `updatedAt`; ID baru dihitung dari ID terbesar sehingga tidak bentrok.

## Fitur dan entitas (sesuai instruksi tugas)

| Fitur | Deskripsi | Entity involved |
| --- | --- | --- |
| Kelola buku | Create, Read, Update, Delete judul, penulis, kategori, penerbit, tahun, rak, ISBN, stok | Buku |
| Kelola anggota | Create, Read, Update, Delete nama, NIM, kontak, status | Anggota |
| Kelola transaksi | Create, Read, Update, Delete peminjaman, pengembalian, dan pembatalan pengembalian | Peminjaman |
| Buat peminjaman | Memilih anggota aktif dan buku; validasi stok; menyimpan transaksi | **Anggota, Buku, Peminjaman** |
| Pengembalian buku | Mengubah status transaksi dan memperbarui stok tersedia | **Peminjaman, Buku** |
| Dashboard | Statistik jumlah buku, stok, anggota aktif, peminjaman | Ketiganya |

### Contoh penggunaan

1. Masuk ke tab **Koleksi Buku** dan klik **Tambah Buku**.
2. Masuk ke tab **Data Anggota** dan klik **Tambah Anggota**.
3. Masuk ke tab **Peminjaman**, klik **Peminjaman Baru**, pilih buku dan anggota, kemudian simpan.
4. Di tabel peminjaman, klik **Kembalikan**. Stok tersedia akan bertambah otomatis.
5. Klik ikon **mata** (atau baris tabel) untuk membuka **Detail**, lalu coba **Edit** dan **Hapus** pada setiap jenis data.

## Aturan bisnis yang dibuat

- Setiap buku memiliki stok total; stok tersedia = stok total dikurangi banyaknya transaksi aktif untuk buku tersebut.
- Peminjaman tidak bisa dilakukan jika stok habis atau anggota nonaktif.
- Satu anggota tidak bisa meminjam judul buku yang sama dua kali secara bersamaan.
- Tanggal jatuh tempo tidak boleh lebih awal dari tanggal peminjaman.
- Buku/anggota yang memiliki riwayat transaksi tidak dapat dihapus sebelum transaksinya dihapus.
- Stok total tidak boleh lebih kecil dari jumlah buku yang masih dipinjam.
- Transaksi dapat dibuat, dilihat, diubah, dihapus, dan ditandai dikembalikan.
- Status `terlambat` muncul otomatis jika tanggal jatuh tempo telah lewat dan transaksi belum dikembalikan.

## Penting: data JSON tanpa database

Data contoh didefinisikan secara langsung pada fungsi `SEED()` dalam **`server.js`** sebagai array berisi objek JavaScript (format data seperti JSON/dictionary). Perubahan ditampung **di memori server**, tidak disimpan dalam database atau file eksternal.

**Perubahan akan hilang jika server dihentikan/direstart**, sesuai batasan tugas. Tombol **Reset data contoh** di sidebar memulihkan seed data tanpa restart.

## Struktur folder

```text
Perpustakaan_Digital_AWS/
├── server.js            # Backend HTTP + API + data JSON di memori
├── package.json         # npm start (tidak perlu install dependencies)
├── public/
│   ├── index.html       # Struktur frontend
│   ├── styles.css       # Tampilan responsif
│   ├── app.js           # Interaksi UI dan pemanggilan API
│   └── favicon.svg      # Ikon aplikasi
├── MULAI-WINDOWS.bat    # Jalankan di Windows
├── MULAI-MAC-LINUX.sh   # Jalankan di macOS/Linux
└── README.md
```

## Endpoint REST API

| HTTP | Endpoint | Fungsi |
| --- | --- | --- |
| GET, POST | `/api/books` | Lihat semua / buat buku |
| GET, PUT, DELETE | `/api/books/:id` | Lihat satu / edit / hapus buku |
| GET, POST | `/api/members` | Lihat semua / buat anggota |
| GET, PUT, DELETE | `/api/members/:id` | Lihat satu / edit / hapus anggota |
| GET, POST | `/api/loans` | Lihat semua / buat transaksi |
| GET, PUT, DELETE | `/api/loans/:id` | Lihat satu / edit / hapus transaksi |
| POST | `/api/loans/:id/return` | Pengembalian buku |
| POST | `/api/loans/:id/undo-return` | Batalkan pengembalian (koreksi) |
| GET | `/api/stats` | Statistik dashboard |
| GET | `/api/health` | Tes server berjalan |
| POST | `/api/reset` | Reset data contoh |

Contoh request menggunakan `curl` (backend harus sudah berjalan):

```bash
curl http://localhost:3000/api/books
```

## Untuk bukti screenshot tugas

Ambil screenshot: (1) Dashboard, (2) halaman Koleksi Buku dengan tombol tambah/edit/hapus, (3) halaman Data Anggota, (4) halaman Peminjaman, (5) popup Tambah Peminjaman, dan (6) hasil peminjaman/pengembalian. Dalam laporan, bedakan screenshot aplikasi dari **screenshot akun AWS** yang diminta tersendiri oleh soal nomor 1.

## Contoh screenshot tampilan

Folder `screenshots/` berisi: dashboard, daftar buku, modal detail buku (Read), formulir peminjaman (Create), daftar peminjaman, dialog konfirmasi hapus (Delete), dan tampilan HP. Semuanya diambil dari versi 2.0 yang sudah diuji.

## Menyiapkan untuk deployment AWS nantinya

Saat melakukan deployment di server atau VM cloud pada praktik berikutnya, atur variabel lingkungan `HOST=0.0.0.0` dan `PORT` sesuai lingkungan, serta pasang reverse proxy/HTTPS dan pengaturan keamanan yang diperlukan. Contoh di terminal Linux cloud:

```bash
HOST=0.0.0.0 PORT=3000 node server.js
```

**Peringatan:** Autentikasi dasar kini tersedia, tetapi aplikasi tetap **bukan sistem siap produksi**: belum ada pemisahan peran admin/anggota, rate limiting login, dan database dengan backup. Jangan mengekspos langsung ke Internet tanpa pengamanan tambahan. Data seed bersifat contoh.


## UPDATE: Login, Register, Logout dan proteksi Dashboard

- **Registrasi:** `POST /api/auth/register` (nama, NIM/ID anggota, email, password, konfirmasi password). Akun disimpan pada `data/accounts.json` dengan hash scrypt + salt; jangan commit file ini.
- **Login:** `POST /api/auth/login` menghasilkan cookie sesi `HttpOnly; SameSite=Lax` (8 jam; opsi 'Ingat saya' 7 hari).
- **Profil aktif:** `GET /api/auth/me`.
- **Logout:** `POST /api/auth/logout`, sesi dinonaktifkan dan cookie dihapus.
- **Proteksi:** `GET /index.html` tanpa sesi akan redirect ke `/login.html`. Seluruh REST API buku/anggota/peminjaman/stats/reset memerlukan sesi.
- **Tidak ada akun bawaan:** buka Register dan daftarkan akun sendiri untuk login.
- **Penyimpanan:** akun bertahan setelah restart server. Sesi disimpan di memori dan akan berakhir saat server restart. Data buku/anggota/peminjaman masih contoh in-memory dan kembali awal setelah restart.
- **Akses lokal:** ekstrak ZIP, buka folder proyek lewat File Explorer, ketik `cmd` pada bilah alamat, jalankan `node server.js`, lalu buka `http://localhost:3000`. Tidak perlu file `.bat`, `npm install`, atau paket tambahan.
- **Pengujian:** jalankan `npm test` untuk verifikasi alur HTTP dan autentikasi.

**Batasan praktikum:** semua akun yang mendaftar memiliki hak pengelolaan data yang sama; belum ada pembagian peran admin/anggota, pembatasan login bertingkat, pemulihan kata sandi, atau database produksi. Deploying publicly membutuhkan rate limiting, HTTPS dan cookie Secure (`FORCE_SECURE_COOKIES=true` di belakang TLS), role-based access control, pengamanan berkas penyimpanan, dan database persisten pada hosting. Hanya prototipe pembelajaran, jangan gunakan akun/password penting.
