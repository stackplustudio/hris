# Implementasi modul 1

## Cakupan

Fondasi UI dan autentikasi memakai stack yang sudah ada: Next.js App Router, Tailwind, Base UI, axios, react-hot-toast, NestJS, serta kontrak sesi bersama dari paket database. Tidak ada perubahan schema, migrasi, DTO backend, kebijakan tenant, atau pengaman Neon.

## Sesi dan rute

| Peran | Tujuan setelah login |
|---|---|
| SUPER_ADMIN | /superadmin |
| COMPANY_ADMIN | /dashboard |
| HR_ADMIN | /dashboard |
| FINANCE_ADMIN | /dashboard/payroll |
| MANAGER | /dashboard/team |
| EMPLOYEE | /portal |

Proxy hanya memeriksa keberadaan cookie. Profil sesi yang diverifikasi API menentukan akses frontend; guard backend tetap menjadi otoritas untuk setiap operasi data. Komponen halaman tidak dipasang sebelum pemeriksaan sesi, peran, dan kewajiban mengganti password selesai. Salah workspace menampilkan penjelasan akses dan tautan kembali.

Provider sesi dipakai ulang oleh halaman di dalam shell untuk menghindari permintaan profil ganda. Refresh 401 tetap mencoba sekali melalui axios. Refresh yang berakhir 401 menutup akses UI dan mengarahkan ke login; gangguan layanan menampilkan tindakan muat ulang.

Rute lama /admin dan /employee dipertahankan sebagai redirect yang menjaga subpath dan query. Halaman bisnis existing dipakai ulang melalui wrapper rute kanonis, sehingga tidak ada salinan logika bisnis baru.

## Autentikasi dan pemulihan

Login, pemulihan dengan kode, serta penggantian password memakai frame, input, tombol, password field, dan pesan kesalahan bersama. Password dapat ditampilkan melalui tombol bernama, pesan error menerima fokus, dan form mencegah pengiriman ganda.

Company Admin dapat membuat kode pemulihan melalui /dashboard/access. Daftar akun berasal dari endpoint users milik tenant aktif; akun nonaktif dan SUPER_ADMIN dikeluarkan dari pilihan. Konfirmasi password administrator dikirim ke endpoint yang sudah ada. Kode hanya ditahan dalam state komponen dan dapat disembunyikan. API tetap mengatur masa berlaku 15 menit, konsumsi sekali pakai, audit, dan pencabutan sesi.

Tidak ada pengiriman email pemulihan otomatis. Kode dibagikan administrator melalui saluran privat setelah identitas pemilik akun diperiksa. Pemulihan Super Admin tidak diperluas oleh perubahan frontend ini.

## Keputusan desain

Pembacaan desain: aplikasi HRIS untuk administrator perusahaan, karyawan, dan administrator platform; karakter Refined Enterprise dengan biru dominan. Dial: ENERGY 1, RHYTHM 2, MOTION 1.

| Keputusan | Alasan |
|---|---|
| Token brand yang sudah ditetapkan | Mempertahankan identitas StackPlus tanpa membuat palet baru. |
| Inter dari next/font | Mengikuti standar tipografi produk dan menjaga keterbacaan formulir serta tabel. |
| Panel biru pada autentikasi desktop | Memisahkan konteks produk dari tugas utama mengisi form; pada mobile prioritas kembali ke form. |
| Shell Admin, ESS, dan platform | Membedakan konteks tugas serta akses; ESS memakai konten lebih sempit dan layanan pribadi. |
| Sidebar ringkas dan drawer | Menjaga area kerja desktop sekaligus menyediakan navigasi yang dapat dipakai pada ponsel. |
| Ikon Lucide yang relevan | Mengikuti pustaka yang sudah dipilih standar, dengan makna presensi, cuti, slip gaji, dan akun. |
| Logo biru dan putih resmi | Menggunakan aset existing yang byte-nya sesuai sumber resmi, sesuai latar terang atau biru. |
| Layanan platform/tim belum aktif dijelaskan dengan teks | Menghindari metrik, menu, atau tindakan palsu sebelum modul bisnis dibangun. |
| Transisi warna saja | Memberi respons hover/focus tanpa animasi berulang atau gangguan pada formulir kerja. |

Nilai token dan isi panduan UI tidak disalin ke dokumentasi ini. Acuan tetap [ui.md](../../docs/ui.md), [DESIGN.md](../../DESIGN.md), dan [PRD.md](../../PRD.md).

## Keamanan dependency

Build mendeteksi versi Next.js yang membutuhkan patch keamanan. Next.js dan eslint-config-next diperbarui dalam lini patch 16.4 ke 16.4.5. Override qs serta baseline-browser-mapping diperbarui dari hasil audit. Lockfile mengikuti perubahan tersebut; tech stack dan threshold audit tidak diubah.

## Batas modul

Pengelolaan tenant/lisensi, persetujuan tim, billing, claims, dan rebuild layar bisnis tetap mengikuti milestone berikutnya. Halaman bisnis existing tetap dapat diakses melalui rute kanonis sesuai peran. Tidak ada klaim bahwa seluruh PRD atau seluruh tampilan modul bisnis telah dibangun ulang.
