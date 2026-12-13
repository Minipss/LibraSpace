# LibraSpace Studio - Twelve-Factor App (Tugas 12 Nomor 4)

Repository yang digunakan: https://github.com/Minipss/LibraSpace

## A. Codebase
Front-end (`public/`) dan back-end (`server.js`, `auth-store.js`) dikelola di satu repository Git. Jangan membuat repository baru jika sudah memiliki repository di atas. Paket ZIP ini tidak menyertakan `.git`; pertahankan folder `.git` yang sudah ada di proyek Anda.

## B. Dependencies
`package.json` mendeklarasikan runtime Node.js >=22.9.0 dan scripts npm. `package-lock.json` mengunci metadata paket. Tidak ada dependency pihak ketiga: front-end memakai HTML/CSS/JavaScript dan browser API; back-end menggunakan modul bawaan Node.js. `npm ci` menguji konsistensi manifest dan lockfile. Gunakan Node.js 22 LTS atau versi LTS lebih baru.

## C. Development Configuration
Konfigurasi back-end dibaca dari environment variables oleh `config.js`, lalu digunakan oleh `server.js` (PORT, HOST, NODE_ENV) dan `auth-store.js` (ACCOUNTS_FILE, FORCE_SECURE_COOKIES). `npm start` dan `npm run dev` memuat `.env` jika ada; environment sistem tetap memiliki prioritas. File `.env.example` adalah template aman untuk dibagikan. `.env`, file akun dan metadata Vercel tidak masuk Git.

Front-end membaca `window.LIBRA_CONFIG` dari `/config.js` sebelum adapter API dan aplikasi dimuat. Server Node menyajikan konfigurasi dinamis `dataMode: api` dan environment dari NODE_ENV. Untuk deployment statis, `npm run build` menjalankan `scripts/build-config.js`, menghasilkan `public/config.js` dari LIBRA_FRONTEND_MODE dan LIBRA_FRONTEND_ENV. Tidak ada rahasia back-end yang diteruskan ke browser. Environment ditampilkan sebagai atribut `data-environment` dan mode sebagai `data-mode` pada elemen HTML. Default build: production/demo. Mode api pada static build hanya cocok bila ada REST API same-origin; Vercel tugas ini tetap demo. Kegagalan API nyata tidak akan memicu fallback demo.

| Variabel | Default | Digunakan untuk |
| --- | --- | --- |
| NODE_ENV | development | Lingkungan Node dan frontend yang dilayani Node |
| PORT | 3000 | Port server Node |
| HOST | 127.0.0.1 | Alamat bind Node |
| ACCOUNTS_FILE | data/accounts.json | File akun lokal (relatif terhadap root proyek) |
| FORCE_SECURE_COOKIES | false | Paksa Secure pada cookie (true untuk HTTPS sesuai kebutuhan) |
| LIBRA_FRONTEND_ENV | production | Label lingkungan build statis |
| LIBRA_FRONTEND_MODE | demo | Pilihan demo/api untuk build statis |

## Langkah Windows: memperbarui proyek yang sudah terhubung GitHub
1. Cadangkan folder lama. Hentikan server jika aktif. Ekstrak ZIP ke lokasi sementara. Salin seluruh ISI folder `Perpustakaan_Digital_AWS` hasil ekstraksi ke folder proyek lama, izinkan Replace. Jangan hapus folder `.git` yang sudah ada; jangan menjalankan git init lagi. Pastikan `.gitignore`, `.env.example`, `.vercelignore` ikut disalin.
2. Buka CMD pada folder proyek lama, lalu jalankan:

```cmd
node -v
npm ci
npm test
copy .env.example .env
npm start
```

Jika .env telah ada, jangan timpa tanpa memeriksa konfigurasi. Buka http://127.0.0.1:3000/ (daftar akun contoh dan login). Untuk membuktikan PORT, hentikan server dengan Ctrl+C, buka `notepad .env`, ubah PORT=3000 menjadi PORT=4000, simpan, lalu `npm start` dan buka http://127.0.0.1:4000/. Jangan memakai password asli. Backend menyimpan akun lokal; buku/anggota/transaksi di memori dan kembali ke seed saat restart.

3. Uji frontend statis, hentikan server Node terlebih dahulu:

```cmd
npm run build
py -m http.server 8000 --directory public
```

Buka http://localhost:8000/index.html#team. Login dan CRUD pada mode ini adalah simulasi browser, tanpa autentikasi nyata. Gunakan data contoh. Hentikan dengan Ctrl+C.

4. Push pembaruan ke repository yang sudah ada:

```cmd
git status --short
git add .
git diff --cached --name-only
git commit -m "Implement Factor III Development Configuration"
git push origin main
```

Periksa daftar file sebelum commit: jangan sertakan `.env`, `data/accounts.json`, token, atau `.vercel/`. Jika pernah terlanjur dilacak, .gitignore saja tidak menghapus riwayat; bersihkan sebelum push. Pastikan anggota menyetujui publikasi foto dan NIM.

5. Vercel (opsional untuk nomor 4, jika ingin memperbarui website Tugas 12): dari project settings, gunakan Other, Build Command `npm run build`, Install Command `npm ci`, Output Directory `public`. Environment Variables: LIBRA_FRONTEND_ENV=production dan LIBRA_FRONTEND_MODE=demo (defaults sama). Gunakan Node.js LTS yang memenuhi engines. Jalankan `vercel --prod` dari proyek yang sudah tertaut. Jangan membuat proyek Vercel baru jika proyek lama sudah ada. Verifikasi alamat dan screenshot tab Deployments aktual. Backend Node.js lokal tidak dideploy melalui konfigurasi statis ini.

6. Untuk membuat ZIP pengumpulan dari commit yang sama dengan GitHub, setelah push:

```cmd
git archive --format=zip --output=../LibraSpace_TwelveFactor_Jawaban.zip HEAD
```

Kumpulkan ZIP tersebut dan URL GitHub. Screenshot tambahan: isi package.json/package-lock.json; isi .env.example (bukan .env); output npm test; server dengan PORT yang sudah diubah; repo dan riwayat commit. Screenshot lama yang ada pada folder screenshots adalah dokumentasi UI sebelumnya, bukan bukti pengujian atau deployment baru.

## Pengujian yang telah disertakan
`npm test` mencakup integrasi HTTP (registrasi, login, CRUD, logout, restart), validasi konfigurasi backend, konfigurasi frontend dan pengecualian rahasia, simulasi CRUD frontend, serta jaminan mode API tidak fallback ke demo. Pengujian otomatis bukan pengujian visual browser. Deployment GitHub/Vercel dan screenshot aktual harus dilakukan pemilik akun.
