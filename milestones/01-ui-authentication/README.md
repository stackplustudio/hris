# Modul 1: Fondasi UI dan autentikasi

Status: implementasi dan quality gate lokal lulus pada 30 November 2026, branch feat/hris-m1-ui-authentication. Hasil CI branch baru belum diklaim sebelum branch dipush dan workflow selesai.

## Hasil

- Komponen form dan tombol mengikuti token produk; Inter, logo biru/putih resmi, serta favicon resmi terpasang.
- Shell Admin, ESS, dan Super Admin memiliki konteks masing-masing, sidebar desktop yang dapat diringkas, serta drawer mobile dengan focus trap, Escape, dan pengembalian fokus.
- Login menentukan tujuan keenam peran dari respons API. Halaman terlindungi memeriksa sesi, peran, serta kewajiban mengganti password sebelum memasang konten.
- Pemulihan dengan kode sekali pakai, konfirmasi password, penggantian password wajib, refresh sesi, sesi berakhir, dan logout memiliki state pemrosesan, kegagalan, serta tindakan pemulihan.
- Company Admin dapat membuat kode pemulihan dengan konfirmasi password melalui endpoint backend existing.
- Alias /admin dan /employee tetap bekerja; halaman bisnis existing digunakan ulang melalui rute /dashboard dan /portal.

## Verifikasi

| Pemeriksaan | Hasil |
|---|---|
| Install lockfile dan Prisma generate | Lulus |
| Typecheck, lint, build | Lulus |
| Unit dan HTTP | 274 lulus |
| Coverage statements / branches / functions / lines | 94,44% / 84,31% / 80,71% / 93,88% |
| Security HTTP | 50 lulus |
| Regression pengaman database | 9 lulus |
| PostgreSQL Neon test | 3 migrasi sesuai, schema drift tidak ditemukan |
| Integration pada dedicated Neon test | 10 lulus |
| Playwright desktop / tablet / mobile | 86 lulus; 4 pengulangan matriks dilewati dengan sengaja |
| Audit production | Tidak ada kerentanan yang diketahui |
| Audit seluruh dependency, threshold HIGH | Lulus; 0 HIGH/CRITICAL, dengan 16 moderate dan 2 low pada dependency development |
| Gitleaks | Tidak ada secret pada staged diff maupun 36 commit riwayat |
| Trivy filesystem | Lulus pada snapshot index Git: vulnerability, secret, dan misconfiguration tanpa temuan HIGH/CRITICAL |

Empat skip hanya menghindari duplikasi: matriks enam breakpoint serta inventaris navigasi lengkap dijalankan sekali pada project desktop, bukan diulang pada project tablet/mobile. Drawer, login keenam peran, error, kontras hasil render, dan touch target tetap diuji pada project masing-masing.

Pemeriksaan browser memakai server hasil build production dan respons API terkontrol dengan fixture yang jelas khusus test. Integration terpisah memakai Neon khusus testing dan seluruh guard yang sudah ada. Tidak ada operasi database production.

## Bukti dan batas

[Catatan implementasi](./IMPLEMENTATION.md) memuat pemetaan rute serta keputusan desain. [Audit Anti-Slop](./AUDIT.md) memuat checklist dan bukti visual. Log lokal berada di artifacts/milestones/01-ui-authentication; screenshot dan laporan Playwright berada di apps/web/test-results dan apps/web/playwright-report. Semua artefak mentah diabaikan Git.

Rebuild modul bisnis, pengelolaan tenant/lisensi, persetujuan tim, claims, dan billing mengikuti milestone berikutnya. Tidak ada email recovery otomatis atau perluasan kebijakan recovery Super Admin.

Audit development masih mencatat advisory low/moderate untuk postcss, ip-address, fast-uri, brace-expansion, glob, dan minimatch. Pembaruan lintas major pada alat globbing tidak dimasukkan diam-diam ke modul UI. Threshold keamanan tetap mengikuti CI existing; tidak ada advisory yang disembunyikan atau pengujian yang dihapus.
