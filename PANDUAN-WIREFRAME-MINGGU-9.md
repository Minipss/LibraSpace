# TUGAS KOMPUTASI AWAN MINGGU KE-9 — FRONTEND WIREFRAME

**Nama proyek:** LibraSpace — Perpustakaan Digital AWS  
**Tugas:** Create your frontend wireframe (AI-Level 2 — Onsite)

## Tabel feature from sketches

| Feature from sketches | To be committed |
|:--|:--:|
| Dashboard | YES |
| Register | YES |
| Login | YES |

## Hasil yang disiapkan

1. **Dashboard** — panel navigasi, ringkasan data buku/anggota/peminjaman, tabel transaksi terbaru, indikator stok dan informasi keterlambatan. Data contoh mengikuti proyek yang diberikan.
2. **Register** — kolom nama lengkap, NIM/ID anggota, email, password, konfirmasi password, serta kotak persetujuan ketentuan.
3. **Login** — kolom email, password, ingat saya, tautan daftar, serta elemen lupa password.

Semuanya menggunakan branding LibraSpace dan dapat dibuka sebagai prototipe interaktif HTML/CSS/JavaScript.

## Cara membuka wireframe (tanpa instalasi)

Di folder hasil ekstraksi, buka salah satu berkas berikut dengan Chrome atau Edge:

- `public/wireframes/index.html` — halaman awal / Dashboard.
- `public/wireframes/dashboard.html` — wireframe Dashboard.
- `public/wireframes/register.html` — wireframe Register.
- `public/wireframes/login.html` — wireframe Login.

Navigasi Dashboard, Register, dan Login tersedia di bagian atas. Tampilan responsif untuk layar kecil.

## Cara menjalankan bersama aplikasi asli

1. Jalankan `MULAI-WINDOWS.bat`, atau `node server.js` dari folder utama.
2. Buka `http://localhost:3000` untuk aplikasi CRUD asli.
3. Buka `http://localhost:3000/wireframes/` tidak otomatis menampilkan index; gunakan `http://localhost:3000/wireframes/index.html`.
4. Buka alamat `http://localhost:3000/wireframes/dashboard.html`, `/wireframes/register.html`, dan `/wireframes/login.html` untuk melihat wireframe per halaman.

## Bukti screenshot

Screenshot wireframe tersimpan di folder `screenshots/wireframes/`:

- `Wireframe_Dashboard.png`
- `Wireframe_Register.png`
- `Wireframe_Login.png`
- `Wireframe_Overview.png` — satu gambar ringkasan ketiga wireframe.

## Catatan penting tentang implementasi

Project sebelumnya sudah memiliki Dashboard nyata dan API CRUD untuk buku, anggota, dan peminjaman. Namun belum menyediakan endpoint untuk registrasi/login, penyimpanan password, atau manajemen sesi.

**Karena instruksi ini meminta wireframe frontend, Login dan Register hanya rancangan antarmuka.** Klik tombol formulir hanya memeriksa kelengkapan input secara lokal; pengguna tidak benar-benar didaftarkan atau diautentikasi. Jangan menjelaskan kepada dosen bahwa fitur autentikasi sudah berfungsi pada backend.

## Contoh proses commit Git

Dari terminal di folder proyek:

```bash
git add public/wireframes PANDUAN-WIREFRAME-MINGGU-9.md screenshots/wireframes
git commit -m "feat: add frontend wireframes for dashboard register login"
```

Perintah di atas hanya berlaku jika folder proyek sudah merupakan repositori Git. Push dilakukan sesuai nama branch dan remote repositori kelas Anda.
