# StackPlus HRIS

HRIS multi-tenant StackPlus dengan frontend Next.js, API NestJS, dan database Neon PostgreSQL. Repository ini memuat fondasi autentikasi, pembatasan akses, kontrak API, dan pengujian untuk pengembangan modul HRIS berikutnya.

**Status: fondasi teknis modul 0 lulus CI pada 30 November 2026.** Migrasi, schema reconciliation, dan integration test dedicated Neon berhasil pada commit merge `78ffb7f`. Lihat [status dan bukti modul 0](./milestones/00-foundation/README.md). Migrasi database aplikasi existing tetap memerlukan peninjauan dan persetujuan terpisah.

**Modul 1: fondasi UI dan autentikasi sudah diimplementasikan dan diverifikasi lokal.** Shell Admin, ESS, dan Super Admin memakai rute kanonis sesuai enam peran. Login, recovery berkode, penerbitan kode oleh Company Admin, penggantian password wajib, dan pengelolaan sesi memakai API existing. Lihat [hasil dan batas modul 1](./milestones/01-ui-authentication/README.md).

| Peran | Rute masuk |
|---|---|
| SUPER_ADMIN | /superadmin |
| COMPANY_ADMIN, HR_ADMIN | /dashboard |
| FINANCE_ADMIN | /dashboard/payroll |
| MANAGER | /dashboard/team |
| EMPLOYEE | /portal |

Rute /admin dan /employee tetap menjadi alias. Company Admin dapat membuka /dashboard/access untuk membuat kode pemulihan akun dengan konfirmasi password. Pemulihan tidak mengirim email otomatis. Halaman bisnis existing dipertahankan untuk rebuild per milestone berikutnya.

## Stack

| Bagian | Teknologi |
|---|---|
| Runtime dan package manager | Node.js 24, pnpm 9.0.0 |
| Workspace | pnpm workspaces, Turborepo |
| Frontend | Next.js 16, React 19, Tailwind CSS 4 |
| Backend | NestJS 11, TypeScript strict |
| Database | Neon PostgreSQL, Prisma 5.22 |
| Pengujian | Jest, Supertest, Node test runner, Playwright |
| CI dan security | GitHub Actions, pnpm audit, Gitleaks, Trivy |

PostgreSQL Server lokal dan Docker tidak diperlukan untuk development atau quality gate utama. Docker tersedia sebagai opsi.

## Struktur proyek

| Lokasi | Isi |
|---|---|
| [apps/web](./apps/web/) | Frontend App Router, komponen, halaman auth, dan workspace HRIS |
| [apps/api](./apps/api/) | API, guard, DTO, service, dan integration test |
| [packages/database](./packages/database/) | Prisma schema aktif, riwayat migrasi, kontrak bersama, dan pengaman database |
| [scripts](./scripts/) | Runner migrasi/integration dan regression test environment |
| [.github/workflows](./.github/workflows/) | Quality gate, security scan, dan validasi Docker opsional |
| [milestones](./milestones/README.md) | Status, catatan implementasi, dan riwayat verifikasi per milestone |

Schema aktif hanya [packages/database/prisma/schema.prisma](./packages/database/prisma/schema.prisma). Source logo yang dipakai aplikasi tersedia di [apps/web/public](./apps/web/public/).

Laporan fase 0 berada di [milestones/00-foundation](./milestones/00-foundation/README.md). Log, audit mentah, alat, dan snapshot lokal disimpan di `artifacts/milestones/00-foundation/` yang diabaikan Git. Root mempertahankan konfigurasi workspace, PRD, acuan desain, serta panduan Neon yang dirujuk aturan arsitektur.

Seluruh package berbagi [pnpm-lock.yaml root](./pnpm-lock.yaml). Jalankan instalasi dari root workspace; jangan membuat atau mengunggah lockfile terpisah di apps atau packages.

## Persiapan

Dari root repository:

```powershell
pnpm install --frozen-lockfile
pnpm db:generate
pnpm --filter @cahyodev/database build
```

Isi environment aplikasi berdasarkan [.env.example](./.env.example). Simpan nilainya pada file .env root atau konfigurasi environment platform. Jangan memakai placeholder sebagai kredensial.

| Variabel | Ketentuan |
|---|---|
| DATABASE_URL | Neon pooled, hostname -pooler, sslmode=require |
| DIRECT_URL | Koneksi direct pada endpoint/database/role yang sama, tanpa -pooler |
| JWT_SECRET, JWT_REFRESH_SECRET | Acak, berbeda, minimal 32 karakter; berbeda untuk setiap environment |
| JWT_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN | Access maksimal 15 menit, refresh lebih lama dan maksimal 30 hari |
| FRONTEND_URL | Origin frontend persis; HTTPS wajib pada production |
| NODE_ENV, PORT | development/test/production, port API default 3001 |
| PROTECTED_DATABASE_TARGETS | Daftar endpoint direct aplikasi/production yang tidak boleh dipakai test |
| DB_MIGRATION_TARGET | Target migrasi aplikasi yang sudah ditinjau; jangan diisi untuk melewati pemeriksaan |

API membaca file root dan mempertahankan file environment API lama sebagai fallback. Variabel dari shell/platform selalu diutamakan.

Untuk mengubah alamat proxy backend pada frontend, isi NEXT_PUBLIC_API_URL melalui environment web lokal atau platform web. Nilainya bersifat publik dan tidak boleh berisi secret. Frontend menggunakan /api pada origin yang sama; backend development default berada di localhost port 3001.

## Database dan migrasi

Pemeriksaan aplikasi yang hanya membaca status serta schema:

```powershell
pnpm db:validate
pnpm db:check
```

Exit code nonzero karena migrasi pending atau schema drift harus ditinjau. Jangan mengubahnya menjadi skip dan jangan mengganti migrasi dengan db push.

**Database Neon existing belum boleh langsung dimigrasi berdasarkan README ini.** Pemeriksaan terakhir menemukan schema drift dan tiga migrasi belum tercatat diterapkan. Tinjau schema aktual, riwayat migrasi, backup, serta rencana baseline/reconciliation pada lingkungan terpisah terlebih dahulu.

Setelah peninjauan target aplikasi dan backup selesai, isi DB_MIGRATION_TARGET dan jalankan:

```powershell
pnpm db:migrate
pnpm db:check
```

Runner memakai Prisma migrate deploy melalui DIRECT_URL. Detail operasi, data lama, dan batas cakupan ada di [catatan implementasi](./milestones/00-foundation/IMPLEMENTATION.md) dan [NEON-TESTING.md](./NEON-TESTING.md).

## Dedicated Neon test

Siapkan branch/project Neon test terpisah, database kosong atau schema-only, serta role test dengan hak terbatas. Jangan menyalin data production. Isi environment test berdasarkan [.env.test.example](./.env.test.example).

Variabel wajib: TEST_DATABASE_URL, TEST_DIRECT_URL, dan TEST_DATABASE_TARGET. PROTECTED_DATABASE_TARGETS harus memuat endpoint aplikasi/production; runner juga menambahkan endpoint aplikasi aktif secara otomatis.

Guard menolak fallback ke URL aplikasi, endpoint yang tumpang tindih, nama database tanpa awalan/akhiran test, role tanpa identitas test, TLS yang tidak sesuai, dan role Neon dengan hak administratif. Identitas server diperiksa sebelum migrasi test atau penulisan fixture.

```powershell
pnpm db:migrate:test
pnpm db:check:test
pnpm test:e2e
```

Ketiadaan environment test menghasilkan kegagalan eksplisit. Integration test ini tetap wajib sebelum modul 0 dinyatakan selesai.

## Menjalankan development

Setelah konfigurasi dan migrasi database development telah diverifikasi:

```powershell
pnpm dev
```

Frontend berjalan pada localhost port 3000, API pada port 3001. Endpoint GET /health memeriksa readiness database; kegagalan database menghasilkan HTTP 503.

Tidak ada akun demo atau password bawaan. Skrip bootstrap admin yang tersedia masih dibatasi database lokal; jangan mengarahkannya ke Neon atau membuat kredensial tetap dalam source.

## Autentikasi dan akses

- Backend mengirim cookie access dan refresh sebagai HttpOnly, SameSite=Lax, serta Secure pada production. Frontend tidak menyimpan token sesi baru di localStorage atau membaca JWT dari respons login.
- Refresh token dirotasi dan diikat ke sesi server. Logout, pergantian password, dan perubahan akses mencabut sesi sesuai alurnya.
- Enam peran: SUPER_ADMIN, COMPANY_ADMIN, HR_ADMIN, FINANCE_ADMIN, MANAGER, dan EMPLOYEE.
- Tenant dan peran diverifikasi pada server. SUPER_ADMIN tidak mendapat bypass untuk membaca data operasional tenant.
- DTO, role guard, dan pemeriksaan kepemilikan melindungi endpoint existing. Pembatasan ini tidak berarti seluruh modul bisnis dalam PRD sudah selesai.
- Generator payroll lama dinonaktifkan sampai sumber gaji dan mesin perhitungan modul payroll tersedia.

## Quality gate tanpa Docker

```powershell
pnpm typecheck
pnpm lint
pnpm test:cov
pnpm test:database-safety
pnpm test:security
pnpm db:migrate:test
pnpm db:check:test
pnpm test:e2e
pnpm build
pnpm --filter web exec playwright install chromium
pnpm test:browser
pnpm audit --prod --audit-level high
pnpm audit --audit-level high
```

Threshold coverage tetap 70% untuk statements, branches, functions, dan lines. Unit/HTTP mock serta browser mock tidak menggantikan pengujian PostgreSQL nyata.

Browser test memakai build frontend production pada port 3100. Pada Windows, Edge terpasang dapat dipakai melalui PLAYWRIGHT_EXECUTABLE_PATH sesuai [panduan testing](./NEON-TESTING.md). Screenshot dan laporan pengujian disimpan lokal dan diabaikan Git.

## CI dan deployment

[Quality gate](./.github/workflows/ci.yml) menjalankan pemeriksaan source dan browser, serta job database-integration wajib yang memakai GitHub environment hris-integration:

- Secrets: TEST_DATABASE_URL dan TEST_DIRECT_URL.
- Variables: TEST_DATABASE_TARGET dan PROTECTED_DATABASE_TARGETS.

[Security workflow](./.github/workflows/security.yml) mempertahankan audit dependency, Gitleaks native, dan Trivy filesystem. [Docker workflow](./.github/workflows/docker-optional.yml) hanya dipicu manual dan bukan gate wajib untuk deployment tanpa Docker.

Jumlah check bergantung pada event. Push setelah merge menjalankan dua job Quality gate dan status deployment Vercel. Tiga job Security scans dipicu oleh PR ke main, jadwal mingguan, atau pemicu manual; workflow ini tidak dipicu oleh push. Typecheck, lint, unit/HTTP test, pengaman database, build, dan browser test adalah langkah dalam job quality-gate, bukan check terpisah.

Jika database-integration gagal, periksa konfigurasi environment GitHub terlebih dahulu. File environment lokal tidak diunggah dan tidak otomatis tersedia pada runner. Ikuti [langkah konfigurasi dan diagnosis CI](./NEON-TESTING.md#konfigurasi-github-actions). Job tetap gagal jika konfigurasi test belum lengkap; jangan mengisi URL production untuk meloloskannya.

Gitleaks tetap memindai riwayat Git. [.gitleaksignore](./.gitleaksignore) hanya mengecualikan enam fingerprint historis badge CircleCI publik dari template NestJS yang sudah dicocokkan dengan upstream. Pengecualian ini tidak berlaku untuk key baru, commit baru, atau seluruh file README.

API dapat dijalankan sebagai proses Node dari workspace yang sudah dibangun. Pasang environment production pada platform, jalankan migrasi yang sudah ditinjau, lalu gunakan pnpm --filter api start:prod. Frontend dapat memakai pnpm --filter web start. Build/validasi image tersedia melalui [Dockerfile API](./apps/api/Dockerfile) bila memilih deployment container.

## Sebelum commit

[.gitignore](./.gitignore) mengecualikan environment nyata, key/credential, dump, backup, aset desain mentah, hasil build/test, cache agent, dan draft PR lokal.

Dokumen internal studio dan folder image asli tetap lokal. Aset runtime public, source, Prisma schema/migrations, workflow, template environment, serta root lockfile harus tetap masuk repository. Simpan salinan aman untuk referensi internal yang tidak disertakan Git.

```powershell
git status --short
git diff --check
git diff --cached --stat
git diff --cached
```

Aturan ignore tidak menghapus file yang sudah tracked atau menghapusnya dari histori. Bila kredensial pernah terunggah, cabut/rotasi kredensial tersebut; perubahan ignore saja tidak menyelesaikan kebocoran.
