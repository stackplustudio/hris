# Verifikasi perubahan Neon dan testing HRIS

Catatan verifikasi awal sebelum CI lulus. Blocker dan hasil gagal di bawah dipertahankan sebagai riwayat, bukan status terkini. Lihat [status penerimaan terbaru](./README.md).

Tanggal: 29 November 2026. Branch: feat/hris-m0-technical-foundation.

**Status modul 0: belum selesai.** Penyesuaian konfigurasi sudah tersedia dan quality gate tanpa database nyata lulus. Migrasi PostgreSQL nyata, reconciliation yang selesai tanpa drift, dan integration test dedicated Neon belum lulus.

## File yang diubah pada penyesuaian ini

| Kelompok | File |
|---|---|
| Contoh environment dan pengabaian secret | [.env.example](../../.env.example), [.env.test.example](../../.env.test.example), [.gitignore](../../.gitignore) |
| Perintah proyek | [package.json](../../package.json), [API package.json](../../apps/api/package.json) |
| Prisma connection/test safety | [test-safety.ts](../../packages/database/test-safety.ts), [database exports](../../packages/database/index.ts) |
| Environment API | [environment.ts](../../apps/api/src/config/environment.ts), [app.module.ts](../../apps/api/src/app.module.ts) |
| Regression konfigurasi | [environment.spec.ts](../../apps/api/src/config/environment.spec.ts), [database-safety.spec.ts](../../apps/api/src/config/database-safety.spec.ts) |
| Setup dan integration test | [setup-unit.ts](../../apps/api/test/setup-unit.ts), [test-safety.guard.ts](../../apps/api/test/test-safety.guard.ts), [app.e2e-spec.ts](../../apps/api/test/app.e2e-spec.ts) |
| Runner dan pengujian runner | [database.cjs](../../scripts/database.cjs), [database.test.cjs](../../scripts/database.test.cjs) |
| CI | [ci.yml](../../.github/workflows/ci.yml), [security.yml](../../.github/workflows/security.yml), [docker-optional.yml](../../.github/workflows/docker-optional.yml) |
| Referensi arsitektur terkait keputusan baru | [AGENTS](../../docs/AGENTS.md), [architecture](../../docs/architecture.md), [database standards](../../docs/database-standards.md), [environment registry](../../docs/env-and-secrets.md), [security rules](../../docs/security-rules.md), [testing runbook](../../docs/testing-runbook.md), [CI/CD](../../docs/ci-cd.md), [security scanning](../../docs/security-scanning.md) |
| Panduan dan laporan | [FOUNDATION](./IMPLEMENTATION.md), [NEON-TESTING](../../NEON-TESTING.md), laporan ini |

[.env](../../.env) di root dibuat sebagai file lokal yang diabaikan Git. Koneksi berasal dari [apps/api/.env](../../apps/api/.env), yang tetap ada dan tidak diubah. Kredensial database lama dipertahankan; secret JWT lokal access/refresh dibuat baru dan terpisah.

Schema [Prisma aktif](../../packages/database/prisma/schema.prisma) sudah memakai PostgreSQL serta directUrl yang sesuai Prisma 5.22. Penyesuaian strategi ini tidak memerlukan upgrade Prisma, adapter baru, atau perubahan model/migrasi tambahan. Dockerfile dan Compose tetap dipertahankan.

## Environment yang diperlukan

Aplikasi memakai DATABASE_URL pooled Neon dan DIRECT_URL direct pada endpoint/database/role sama, dengan TLS. Runner memuat .env root; file API lama menjadi fallback bila root belum ada. Environment platform/shell tetap diutamakan.

Database test memerlukan TEST_DATABASE_URL, TEST_DIRECT_URL, dan TEST_DATABASE_TARGET pada file .env.test atau CI. Template disediakan. File test tidak boleh menimpa URL aplikasi, daftar endpoint terlindungi, atau NODE_ENV.

PROTECTED_DATABASE_TARGETS menyimpan identitas endpoint aplikasi/production tanpa kredensial; runner otomatis menambahkan endpoint koneksi aplikasi aktif. TEST_DATABASE_TARGET harus cocok persis. Endpoint test harus berbeda, database bernama *_test/test_*, dan role memiliki segmen test. Role Neon test tidak boleh memiliki atau mewarisi superuser, create role/database, replication, atau bypass RLS.

Pembatasan hak akses di Neon tetap wajib; validasi URL bukan pengganti izin database. Gunakan branch/project test schema-only atau database kosong, tanpa data production. Database test dan role terbatas belum disediakan pada sesi ini.

DB_MIGRATION_TARGET hanya diisi untuk migrasi aplikasi setelah target, backup, dan reconciliation ditinjau. Nilai ini sengaja belum diisi otomatis pada .env root.

## Menjalankan migration dan testing tanpa Docker

Panduan lengkap dan langkah provisioning ada di [NEON-TESTING](../../NEON-TESTING.md).

```powershell
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:validate

# Pemeriksaan aplikasi baca-saja; pending/drift menghasilkan nonzero.
pnpm db:check

# Setelah dedicated Neon test dikonfigurasi.
pnpm db:migrate:test
pnpm db:check:test
pnpm test:e2e

pnpm typecheck
pnpm lint
pnpm test:cov
pnpm test:database-safety
pnpm test:security
pnpm build
pnpm --filter web exec playwright install chromium
pnpm test:browser
pnpm audit --prod --audit-level high
pnpm audit --audit-level high
```

Migration menggunakan migrate deploy ke DIRECT_URL. Runner memeriksa identitas server dan hak role sebelum migrasi test atau penulisan fixture. Tidak ada fallback ke URL aplikasi. URL/password disalurkan lewat environment child dan disunting dari output error, bukan dimasukkan ke argumen command.

Untuk aplikasi existing, selesaikan reconciliation dan peninjauan backup dahulu, isi DB_MIGRATION_TARGET, lalu gunakan pnpm db:migrate. Jangan menandai migrasi applied hanya karena sebagian tabel sudah ada.

## Hasil verifikasi

| Pemeriksaan | Hasil |
|---|---|
| Prisma Client generate dan validasi schema | Lulus, Prisma 5.22.0 |
| Koneksi Neon pooled | Berhasil; database dan role sesuai URL, hanya query identitas baca-saja |
| Koneksi Neon direct | Berhasil untuk migrate status dan schema diff baca-saja |
| Lint dan typecheck semua workspace | Lulus |
| Production build API, web, database | Lulus |
| Unit + HTTP mock | 274 tes, 17 suite lulus |
| Coverage API | Statements 94.37%, branches 84.31%, functions 80.71%, lines 93.79%; threshold tetap 70% |
| Regression runner/environment | 9 tes lulus, tanpa database |
| Security HTTP terpisah | 50 tes lulus; suite ini juga termasuk dalam unit/HTTP di atas |
| Browser | 30 tes lulus pada desktop, tablet, mobile; API mock |
| Audit production | 0 high/critical, 11 moderate |
| Audit seluruh dependency | 0 high/critical, 27 moderate dan 2 low |
| YAML workflow dan struktur gate | Parse lulus; tidak ada PostgreSQL service container atau command Docker pada workflow utama; job integration tetap wajib |
| Migration test dan integration nyata | Terblokir sebelum koneksi test: TEST_DATABASE_URL, TEST_DIRECT_URL, dan TEST_DATABASE_TARGET belum tersedia |
| Schema reconciliation aplikasi existing | Belum lulus: ditemukan drift dan tiga migrasi belum tercatat diterapkan |
| GitHub Actions, Gitleaks native, Trivy filesystem | Run PR #1 telah diperiksa; security scan direproduksi dan diperbaiki lokal. Run GitHub untuk perubahan terbaru masih perlu dijalankan |
| Docker build/container scan | Opsional; tidak dijalankan pada sesi ini |

Bukti perintah tersedia pada log .m0-neon-* yang diabaikan Git. Kegagalan preflight integration menghasilkan exit code 1; tidak diubah menjadi skip atau dianggap berhasil.

Diagnostik Neon existing menemukan perubahan yang masih diperlukan pada tabel sesi/pemulihan password, enum peran dan status, kolom uang integer/timestamp, index, serta foreign key tenant. Ketiga migrasi belum tercatat diterapkan. Ini bukan bukti database kosong. Tidak ada migrate deploy, migrate resolve, db push, reset, atau penulisan fixture yang dijalankan terhadap koneksi aplikasi existing.

## Audit akhir perubahan

- Core: status pending database dan batas pengujian dinyatakan jelas; tidak ada klaim modul selesai, security scan lulus, atau integrasi nyata lulus tanpa bukti.
- Code comments: komentar baru menjelaskan isolasi endpoint dan penyaluran secret; tidak memakai banner, emoji, atau narasi tiap baris. Filter komentar tidak dipakai untuk mengubah business logic.
- Copywriting: error menyebut variabel yang harus diisi; panduan menjelaskan perintah dan kegagalan yang nyata.
- UI/human/layoutmobile: tidak ada perubahan UI/CSS pada penyesuaian Neon ini. Browser test yang dipertahankan memeriksa reflow desktop/tablet/mobile, 200% text size, keyboard, focus, kontras, serta state sesi. Hasil ini tidak mengklaim audit seluruh modul HRIS.
- Test keselamatan mencakup URL aplikasi sebagai test, denylist kosong, endpoint tumpang tindih, alias loopback, role administratif, identitas server berbeda, TLS salah, query routing/schema override, serta URL/password pada output.

Codebase Memory digunakan untuk menelusuri pengaman dan konfigurasi; index diperbarui setelah perubahan. Pemeriksaan source langsung melengkapi cakupan graph yang bersifat best effort.

## Pekerjaan yang masih tersisa

1. Provision dedicated Neon test dan role terbatas; isi .env.test melalui file lokal, bukan chat.
2. Jalankan migrate deploy pada Neon test, pastikan status dan schema diff bersih, lalu luluskan integration test PostgreSQL nyata.
3. Tinjau baseline/reconciliation database existing pada lingkungan terpisah yang aman, termasuk backup dan isi riwayat migrasi. Jangan langsung menerapkan tiga migrasi pada database existing berdasarkan status pending saja.
4. Konfigurasikan GitHub environment hris-integration: dua URL sebagai Secrets, target test dan daftar endpoint production sebagai Variables. Jalankan pipeline sebenarnya dan jadikan database-integration required check.
5. Jalankan Gitleaks native dan Trivy filesystem pada CI; Docker hanya diperlukan jika memilih jalur validasi/deployment container.
6. Tutup audit dan commit final modul 0 setelah gate wajib PostgreSQL berhasil. Perubahan saat ini berada pada branch modul 0; modul belum ditandai selesai.

Referensi koneksi: [Neon Prisma guide](https://neon.com/docs/guides/prisma). Panduan provider saat ini membahas Prisma lebih baru; proyek ini mempertahankan Prisma 5 sesuai arsitektur, dengan pasangan pooled/direct yang telah diverifikasi baca-saja.

## Perbaikan check GitHub PR #1

Tanggal pemeriksaan: 29 November 2026. Head PR yang diperiksa: 0f25e0f23c5e2f9fe9b69fa231c7b0295e78292b. Run Quality gate pull request: 46243451582. Run Security scans: 46243451620.

Job quality-gate dan dependency-audit lulus pada GitHub. Job database-integration gagal pada pnpm db:migrate:test; dua job security gagal saat pemindaian. API GitHub publik menyediakan status langkah, tetapi unduhan log lengkap memerlukan akses akun sehingga pesan error migrasi remote belum dapat dibaca.

### Penyebab dan perubahan

- Trivy 0.70.0 menemukan temuan high/critical pada dua lockfile package lama. Root lockfile tidak memiliki temuan high/critical pada pemindaian yang sama. Lockfile duplikat di apps/web dan packages/database dihapus; seluruh importer dan dependency tetap di root lockfile. Gitignore mencegah lockfile package muncul kembali. Tidak ada advisory, package, atau direktori source yang dikecualikan dari scan.
- Gitleaks 8.24.3 menemukan enam fingerprint generic-api-key pada baris badge CircleCI template NestJS di riwayat README API. Nilainya dicocokkan persis dengan template resmi upstream. Referensi badge yang tidak dipakai dihapus dari source saat ini. [.gitleaksignore](../../.gitleaksignore) hanya memuat enam fingerprint commit/file/rule/baris tersebut, tanpa pengecualian menyeluruh untuk README, environment, rule, atau commit baru.
- [CI](../../.github/workflows/ci.yml) mendapat preflight empat variabel dedicated Neon test. Kegagalan menyebut nama variabel yang kurang tanpa mencetak nilainya. Migrasi, schema check, integration test, concurrency, environment, dan pengaman production tetap wajib.
- [README](../../README.md) dan [panduan Neon](../../NEON-TESTING.md) menjelaskan root lockfile serta konfigurasi GitHub yang harus diisi terpisah dari environment lokal. Negasi template pada [.gitignore](../../.gitignore) dibatasi pada dua template root yang ditinjau.

### Bukti verifikasi perbaikan

- Native scanner diunduh dari release resmi dan SHA256 arsip Windows dicocokkan dengan checksum release. Pemindaian tidak membutuhkan Docker.
- Gitleaks git pada riwayat repository: exit code 0 setelah enam false positive historis yang ditinjau dikecualikan. Canary sintetis pada file dan baris yang sama di commit baru tetap terdeteksi, exit code 1.
- Trivy filesystem dengan vuln,secret,misconfig dan severity HIGH,CRITICAL pada salinan checkout Git yang telah diberi perubahan: exit code 0. Root lockfile dan Dockerfile API tetap dipindai. Salinan checkout menghindari hasil palsu dari dependency lokal, environment lokal, dan alat diagnostik yang tidak dikirim ke CI.
- Frozen install dari root lulus tanpa perubahan pada root lockfile. Generate Prisma Client, typecheck, lint, coverage unit/HTTP (274 tes, 17 suite), 9 regression database-safety, 50 security HTTP, production build, dan 30 browser test desktop/tablet/mobile juga lulus pada verifikasi ulang ini.
- pnpm audit --prod --audit-level high dan pnpm audit --audit-level high masing-masing exit code 0. Temuan yang tetap dilaporkan: production 11 moderate; seluruh dependency 27 moderate dan 2 low. Laporan JSON dipakai untuk membaca rincian temuan; keputusan gate mengikuti perintah yang sama persis dengan CI.
- YAML workflow berhasil diparse. Tujuh kasus preflight meliputi seluruh variabel hilang, setiap variabel hilang, whitespace, dan variabel lengkap; tidak ada nilai canary yang tercetak. Perintah migrasi, schema check, dan integration test masih ada tanpa continue-on-error.
- Percobaan pnpm db:migrate:test lokal berhenti dengan TestSafetyGuard sebelum koneksi test karena TEST_DATABASE_URL, TEST_DIRECT_URL, dan TEST_DATABASE_TARGET belum tersedia. Tidak ada fallback, migrasi, atau fixture yang dijalankan pada database aplikasi.
- API deployments GitHub mengonfirmasi dua status failure pada environment hris-integration untuk head PR yang diperiksa. Deployment Preview berstatus success. Banner deployment gagal tidak membuktikan deployment Vercel gagal.
- Dua puluh empat kasus git check-ignore lulus, termasuk secret, template root, template nested, lockfile package, root lockfile, migration, source, dan aset runtime. Audit kandidat Git menemukan 0 nilai secret lokal, 0 kandidat aset mentah, dan 0 file besar. git diff --check lulus.

Run GitHub setelah perubahan ini, migrasi PostgreSQL nyata, schema reconciliation, dan integration test tetap belum terverifikasi. Ini bukan laporan bahwa semua check GitHub sudah hijau atau modul 0 selesai. Lihat konfigurasi yang perlu diisi pada [panduan CI Neon](../../NEON-TESTING.md#konfigurasi-github-actions).

### Audit Anti-Slop untuk perbaikan CI

- Core / evidence: PASS. Hasil lokal, status GitHub lama, dan blocker Neon dibedakan; tidak ada klaim modul 0 atau pipeline terbaru selesai tanpa bukti.
- Code comments: PASS. Komentar baru menjelaskan alasan root lockfile dan cakupan fingerprint historis. Tidak ada perubahan komentar yang dipakai sebagai alasan mengubah business logic.
- Copywriting: PASS. Anotasi CI menyebut nama variabel yang kurang, jenis tempat penyimpanan, dan panduan yang harus dibaca tanpa mencetak nilai secret.
- UI, human, dan layoutmobile: tidak berlaku untuk perubahan konfigurasi/dokumentasi ini; tidak ada UI, CSS, komponen, logo, atau asset baru. Tiga puluh browser test tetap dijalankan sebagai regresi, bukan klaim audit visual seluruh HRIS.
