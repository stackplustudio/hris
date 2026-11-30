# Neon dan pengujian HRIS tanpa Docker

Keputusan 29 November 2026: Neon PostgreSQL adalah database utama. PostgreSQL Server lokal dan Docker tidak diperlukan untuk development maupun quality gate utama. Docker Compose dan validasi image tetap tersedia sebagai opsi.

Prisma tetap versi 5.22. Datasource aktif menggunakan `DATABASE_URL` untuk runtime dan `DIRECT_URL` untuk migrasi. Tidak diperlukan upgrade major Prisma atau adapter serverless untuk koneksi TCP NestJS ini.

## Environment

Simpan konfigurasi aplikasi pada [.env](./.env), dengan contoh pada [.env.example](./.env.example). Runner database membaca file root; file lama [apps/api/.env](./apps/api/.env) hanya menjadi fallback jika file root belum ada. API memprioritaskan file root. Variabel yang dipasok platform/shell mengalahkan file.

File root telah dibuat dari URL Neon pada file API lama. File lama tidak diubah. URL direct memakai endpoint yang sama tanpa `-pooler`; kedua URL memakai TLS. Secret JWT lokal access dan refresh dibuat baru dan terpisah. Kredensial tidak dicatat di laporan maupun Git.

| Variabel | Kegunaan |
|---|---|
| `DATABASE_URL` | Runtime Neon pooled, hostname mengandung `-pooler`, `sslmode=require` |
| `DIRECT_URL` | Endpoint yang sama tanpa pooler, database dan role sama, `sslmode=require` |
| `PROTECTED_DATABASE_TARGETS` | Daftar host-direct:5432/database aplikasi/production, dipisahkan koma; tanpa password |
| `DB_MIGRATION_TARGET` | Identitas target aplikasi yang ditinjau sebelum migrasi; sengaja belum diisi otomatis |
| `TEST_DATABASE_URL` | Runtime pooled database test khusus |
| `TEST_DIRECT_URL` | URL direct database test yang sama |
| `TEST_DATABASE_TARGET` | Identitas persis host-direct:5432/database test |

Variabel aplikasi lain, termasuk JWT, tetap mengikuti [registry environment](./docs/env-and-secrets.md). Jangan menaruh URL lengkap atau password pada argumen command, chat, screenshot, atau GitHub Variables.

## Provisioning database test

1. Siapkan branch/project Neon khusus integration test dengan **schema-only atau database kosong**. Jangan menyalin data production.
2. Gunakan endpoint yang berbeda dari seluruh endpoint aplikasi/production. Nama database harus `hris_test`, `test_hris`, atau pola awalan/akhiran test yang sama.
3. Buat role khusus, misalnya `hris_test_runner`, melalui SQL administrator pada branch test. Role tidak boleh memiliki atau mewarisi superuser, create database, create role, replication, atau bypass RLS; jangan memakai `neondb_owner`.
4. Berikan hanya hak CONNECT pada database test dan USAGE/CREATE pada schema public serta kepemilikan/hak objek yang diperlukan migrasi. Role tidak boleh mempunyai akses ke production. Pemeriksaan koneksi aplikasi tidak menggantikan konfigurasi izin di Neon.
5. Salin [.env.test.example](./.env.test.example) menjadi `.env.test` di root dan isi tiga variabel test. File ini tidak boleh berisi `DATABASE_URL`, `DIRECT_URL`, atau daftar endpoint production.
6. Isi `PROTECTED_DATABASE_TARGETS` di environment aplikasi dengan seluruh endpoint production yang perlu dilindungi. Runner juga memasukkan endpoint aplikasi aktif secara otomatis.

Neon branch dengan database default `neondb` dan role owner administratif belum memenuhi pengaman test ini. Provisioning perlu dilakukan sebelum test dapat berjalan. Tidak ada reset, truncate global, atau penghapusan database otomatis.

## Migration dan reconciliation

Dari root, Node 24 dan pnpm 9:

```powershell
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:validate
pnpm db:check
```

`db:check` hanya membaca status migrasi dan membandingkan database aktual dengan schema Prisma. Status pending/drift menghasilkan exit code nonzero. Hasil nonzero tidak boleh ditandai lulus.

Untuk database test yang telah diprovisikan:

```powershell
pnpm db:migrate:test
pnpm db:check:test
pnpm test:e2e
```

Sebelum migrasi test menulis apa pun, runner memvalidasi target dan memeriksa `current_database()`, `current_user`, serta hak role yang diwarisi. Migration memakai `prisma migrate deploy`, kemudian status dan schema diff. Secret hanya diteruskan lewat environment proses child.

Untuk aplikasi/staging/production, tinjau schema existing, riwayat `_prisma_migrations`, data lama, backup, dan pemulihan terlebih dahulu. Isi `DB_MIGRATION_TARGET` dengan identitas direct yang telah ditinjau, lalu:

```powershell
pnpm db:migrate
pnpm db:check
```

Jangan menjalankan perintah ini pada database existing hanya karena URL tersedia. Bila schema pernah dibuat memakai `db push`, lakukan reconciliation dan baseline secara manual berdasarkan schema nyata. Jangan memakai `migrate resolve --applied` untuk migrasi yang hanya cocok sebagian. Runner tidak melakukan baseline otomatis, `db push`, `migrate dev`, atau reset.

## Seluruh pengujian tanpa Docker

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

Windows dapat memakai Edge terpasang dengan mengisi `PLAYWRIGHT_EXECUTABLE_PATH`. Unit dan HTTP test menggunakan mock; browser test menguji frontend production dengan respons API mock. Ketiganya tetap dipertahankan, tetapi bukan bukti bahwa migrasi atau integration test PostgreSQL nyata telah berhasil.

## CI dan opsi Docker

[CI](./.github/workflows/ci.yml) memiliki job quality gate tanpa database lokal dan job `database-integration` wajib yang memakai GitHub environment `hris-integration`:

- Secrets: `TEST_DATABASE_URL`, `TEST_DIRECT_URL`.
- Variables: `TEST_DATABASE_TARGET`, `PROTECTED_DATABASE_TARGETS`.
- Database test dipakai secara serial melalui concurrency group.
- Secret yang tidak tersedia menyebabkan job gagal jelas; integration test tidak di-skip atau diganti mock. PR dari fork memerlukan alur review maintainer sebelum mendapat akses secret; jangan gunakan `pull_request_target` untuk menjalankan kode PR dengan secret.

### Konfigurasi GitHub Actions

File environment lokal tidak dikirim ke GitHub. Di repository, buka Settings > Environments > hris-integration. Buat environment tersebut jika belum tersedia, kemudian isi:

| Tempat | Nama | Isi |
|---|---|---|
| Environment secrets | TEST_DATABASE_URL | URL pooled untuk database test khusus |
| Environment secrets | TEST_DIRECT_URL | URL direct untuk database dan role test yang sama |
| Environment variables | TEST_DATABASE_TARGET | host-direct:5432/nama_database_test yang cocok persis |
| Environment variables | PROTECTED_DATABASE_TARGETS | Seluruh target aplikasi/production, dipisahkan koma, tanpa URL lengkap atau kredensial |

Jangan memasukkan URL database pada Variables, source, atau chat. Gunakan endpoint Neon test yang berbeda dan role test terbatas sesuai bagian provisioning. Menambahkan secret aplikasi DATABASE_URL saja tidak memenuhi konfigurasi integration test.

Job memeriksa keempat variabel sebelum instalasi dependency, lalu menjalankan pemeriksaan target, TLS, identitas server, dan hak role sebelum migrasi. Pemeriksaan awal hanya memastikan variabel tersedia; hasilnya bukan bukti koneksi atau izin database sudah benar.

| Kegagalan | Tindakan |
|---|---|
| Dedicated Neon test configuration missing | Isi nama Secrets/Variables yang disebutkan anotasi pada environment hris-integration |
| TestSafetyGuard | Periksa pemisahan endpoint, nama database/role test, TLS, target eksplisit, dan denylist; jangan melemahkan guard |
| Prisma authentication/connection error | Periksa kredensial role test, endpoint direct, dan akses jaringan Neon; jangan memakai koneksi production sebagai pengganti |
| Migration pending atau schema drift | Tinjau riwayat dan schema pada database test; selesaikan reconciliation sebelum menjalankan integration test |

Setelah konfigurasi benar dan perubahan workflow sudah didorong ke branch PR, jalankan ulang job yang gagal. Satu database test bersama tetap dipakai secara serial. Kegagalan job yang memakai environment dapat ditampilkan GitHub sebagai deployment environment gagal; periksa nama environment dan hasil Vercel secara terpisah.

[Security workflow](./.github/workflows/security.yml) mempertahankan audit dependency, Gitleaks native, dan Trivy filesystem. [Docker workflow](./.github/workflows/docker-optional.yml) hanya berjalan manual. Build/scan container bukan penghambat modul 0 untuk deployment tanpa Docker.

Developer yang memilih database lokal dapat memakai [compose.test.yml](./compose.test.yml), dengan URL test lokal port 5433, nama *_test, target eksplisit, dan endpoint aplikasi terlindungi yang berbeda. Ini pilihan tambahan, bukan pengganti pembuktian Neon test yang menjadi target utama.

## Status penerimaan

Migrasi PostgreSQL nyata, schema reconciliation, dan integration test dedicated Neon telah lulus pada CI commit merge `78ffb7f` pada 30 November 2026. Lihat [status dan bukti penerimaan modul 0](./milestones/00-foundation/README.md). Pengujian database tetap wajib untuk perubahan berikutnya; Docker tetap opsional. [Riwayat verifikasi awal](./milestones/00-foundation/VERIFICATION-HISTORY.md) mempertahankan hasil pemeriksaan sebelum penerimaan.
