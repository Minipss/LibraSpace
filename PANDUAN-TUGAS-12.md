# LibraSpace — Tugas 12

1. Ekstrak ZIP. Upload isi folder Perpustakaan_Digital_AWS ke repository GitHub (bukan file ZIP).
2. Buka Vercel → Add New → Project → Import repository. Pilih Other, Root Directory ./, Output Directory public. Build Command: npm run build; Install Command: npm ci; konfigurasi tersedia di vercel.json. Lihat PANDUAN-TWELVE-FACTOR.md untuk pembaruan.
3. Klik Deploy. Setelah Ready, buka domain yang diberikan dan pilih Profil Kelompok. Link langsung profil: https://DOMAIN-ANDA/index.html#team.
4. Screenshot tab Deployments dengan status Ready dan website dengan domain terlihat. Lampirkan link serta bukti asli dalam ZIP jawaban bersama kode ini.

## Uji lokal
Jalankan `npm run build` terlebih dahulu, kemudian `python -m http.server 8000 --directory public` (atau `py -m http.server 8000 --directory public` di Windows), buka http://localhost:8000/.

## Mode aplikasi
Vercel menyajikan front-end statis. CRUD menggunakan data contoh pada LocalStorage. Login/register merupakan simulasi tanpa penyimpanan password dan tidak memberikan autentikasi nyata. Jangan gunakan password atau data sensitif asli. Dashboard demo dapat diakses tanpa login. Backend Node.js asli tetap tersedia untuk praktikum lokal (npm start, port 3000); akun lama tidak disertakan.

Pastikan seluruh anggota menyetujui publikasi foto dan NIM sebelum deployment publik. Screenshot terdahulu bukan bukti deployment Vercel.

## Pembaruan desain Studio
Halaman Profil Kelompok memakai hero editorial, kartu anggota responsif, dan foto kebersamaan dengan narasi visual. Foto asli tetap dipertahankan.
