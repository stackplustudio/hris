# Fondasi teknis HRIS, modul 0

Catatan implementasi fondasi. Lihat [status penerimaan terbaru](./README.md); bagian verifikasi awal di bawah merekam hasil saat implementasi. Jalankan seluruh perintah dari root workspace.

Panduan ini menjelaskan perubahan dan operasi modul 0. Aturan arsitektur tetap merujuk pada [docs/](../../docs/), kebutuhan produk pada [PRD.md](../../PRD.md), dan desain pada [DESIGN.md](../../DESIGN.md). Panduan ini tidak menggantikan ketiganya.

## Kontrak yang berlaku

- Schema aktif hanya [packages/database/prisma/schema.prisma](../../packages/database/prisma/schema.prisma). Schema dan PrismaService duplikat pada API telah dihapus.
- Prisma tetap versi 5; runtime API memakai paket database yang sudah dikompilasi. Build paket tersebut mendahului build, typecheck, dan pengujian API.
- Paket langganan memakai `PRO`. Enum status klaim menyimpan `WAITING_MANAGER_APPROVAL`; modul klaim belum dibangun.
- Enam peran adalah `SUPER_ADMIN`, `COMPANY_ADMIN`, `HR_ADMIN`, `FINANCE_ADMIN`, `MANAGER`, dan `EMPLOYEE`. Prisma memetakan `HR_ADMIN` ke nilai database lama `HR_STAFF`, sehingga data lama tidak perlu diganti secara destruktif.
- `SUPER_ADMIN` mengelola tenant. Akses data operasional perusahaan memerlukan konteks tenant yang sah; tidak ada bypass tenant untuk admin platform.
- ID tenant berasal dari sesi server. Parameter tenant dari klien, bila disertakan, harus sama. Manager dibatasi ke dirinya dan bawahan langsung; employee ke data sendiri. Foreign key gabungan memperkuat relasi antar-entitas dalam tenant yang sama.
- Semua endpoint terkunci melalui guard global. Pengecualian publik disengaja: login, registrasi perusahaan, refresh, logout idempoten, pemulihan dengan kode, dan health check.
- DTO menolak properti asing, memvalidasi UUID, membatasi ukuran halaman dan isi request. Respons tidak mengembalikan password atau hash token.

## Sesi dan password

Browser memakai proxy Next.js dengan origin yang sama melalui `/api`. Cookie `token` dan `refresh_token` memakai HttpOnly, SameSite=Lax, serta Secure pada production. JavaScript tidak menerima token melalui body login dan tidak menyimpan token sesi baru di localStorage.

Access token maksimal 15 menit. Refresh token memakai secret terpisah, rotasi atomik, dan hash yang disimpan di AuthSession. Pemakaian ulang refresh token lama mencabut sesi terkait. Role dan status akun dibaca lagi dari database pada request terautentikasi.

Logout mencabut sesi pada server. Pergantian password mencabut seluruh sesi pengguna. Akun karyawan baru wajib mengganti password sementara sebelum menggunakan endpoint operasional. Bcrypt menerima password 8 sampai 72 byte; bootstrap admin meminta 12 sampai 72 byte.

Pemulihan saat ini memakai kode acak sekali pakai, berlaku 15 menit. Company Admin menerbitkan kode melalui `POST /auth/password-reset-tokens` dengan `userId` dan konfirmasi `currentPassword`, hanya untuk akun aktif dalam tenant sendiri. Admin menyampaikan kode melalui saluran pribadi. Tidak ada klaim pengiriman email otomatis. Pengguna menyerahkan `token` dan `newPassword` ke `PATCH /auth/reset-password`.

Perubahan peran memakai `PATCH /users/:id/role`, khusus Company Admin. Target harus akun operasional dalam tenant sendiri; peran yang dapat ditetapkan hanya HR Admin, Finance Admin, Manager, atau Employee. Endpoint melindungi pemilik perusahaan, admin platform, dan akun sendiri, mencatat audit, serta mencabut sesi target.

## Migrasi dan data lama

Jangan mengubah migrasi historis [20260715103121_init_user_table](../../packages/database/prisma/migrations/20260715103121_init_user_table/migration.sql). Model LegacyCoreUser mempertahankan tabel `User` historis, tetapi autentikasi tidak menggunakannya. Akun historis tidak otomatis menjadi akun HRIS atau admin platform.

Dua migrasi baru memiliki tujuan berbeda:

1. [Rekonsiliasi HRIS v1](../../packages/database/prisma/migrations/20261128000100_reconcile_hris_v1/migration.sql) menambahkan struktur HRIS yang sebelumnya tidak tercatat dalam riwayat migrasi.
2. [Secure foundation](../../packages/database/prisma/migrations/20261128000200_secure_foundation/migration.sql) menambahkan sesi, kode pemulihan, timestamp, soft delete, index, foreign key tenant gabungan, dan kolom integer Rupiah. Migrasi ini memakai transaksi dan menolak data ambigu.

Migrasi kedua memetakan plan lama `GROWTH` menjadi `PRO`, menormalkan email, serta menyalin nilai uang lama yang berupa integer aman ke BigInt. Nilai pecahan, non-finite, integer di luar batas presisi Float, plan tidak dikenal, email hasil normalisasi yang bentrok, dan relasi lintas tenant memerlukan peninjauan data sebelum migrasi dapat berhasil.

Kolom plan dan uang lama dipertahankan untuk fase expand. Kolom uang Float bukan jalur penulisan uang baru. Pembacaan payroll mengutamakan kolom Rupiah integer dan mengirim bigint sebagai string desimal; frontend mempertahankan digitnya saat memformat. Penghapusan kolom lama memerlukan migrasi contract terpisah setelah rekonsiliasi dan pemindahan seluruh konsumen pada modul payroll.

### Neon untuk development dan integration test

Keputusan 29 November 2026 mengganti prasyarat PostgreSQL lokal dengan Neon cloud. Server PostgreSQL lokal dan Docker tidak wajib. File root .env memuat aplikasi, sedangkan .env.test hanya memuat URL dan identitas Neon test khusus. File lama apps/api/.env dipertahankan.

Ikuti [panduan Neon dan test tanpa Docker](../../NEON-TESTING.md). Runner menolak penggunaan URL aplikasi sebagai fallback test, endpoint production yang dilindungi, role administratif, dan identitas server yang tidak sesuai. Migrasi aplikasi memerlukan DB_MIGRATION_TARGET yang sudah ditinjau.

```powershell
pnpm db:validate
pnpm db:check
pnpm db:migrate:test
pnpm db:check:test
pnpm test:e2e
```

Compose test tetap tersedia sebagai opsi lokal. Bootstrap admin lokal tetap dibatasi lokal; skrip ini tidak dijalankan otomatis di Neon.

### Database existing

Belum ada database deployment yang dimigrasi oleh pekerjaan ini. Sebelum menerapkan perubahan ke database existing:

1. Ambil backup dan verifikasi pemulihannya di lingkungan terpisah.
2. Inventarisasi schema aktual, enum, constraint, jumlah data, dan isi `_prisma_migrations`.
3. Bandingkan schema aktual dengan SQL migrasi historis dan rekonsiliasi v1. Periksa pula keberadaan tabel `User` historis.
4. Bila schema dibuat melalui `db push`, tentukan baseline berdasarkan hasil perbandingan. Gunakan `migrate resolve --applied` hanya untuk migrasi yang seluruh strukturnya memang sudah ada. Jangan menandai migrasi applied hanya karena sebagian tabel ada.
5. Tinjau email bentrok, data uang, dan relasi lintas tenant. Migrasi tidak menghapus atau membulatkan data bermasalah secara otomatis.
6. Jalankan migrasi di salinan database, cek hasil diff dan integrity test, lalu jadwalkan deployment dengan kredensial dan backup yang disetujui.

Seluruh sesi JWT lama akan meminta login ulang karena token baru harus terikat ke AuthSession. Isi konfigurasi wajib sesuai [.env.example](../../.env.example) dan [registry environment](../../docs/env-and-secrets.md). Secret access dan refresh harus acak, berbeda, serta minimal 32 karakter. Pembaruan strategi Neon membuat .env root dari koneksi lama dan mempertahankan apps/api/.env; rincian ada di NEON-TESTING.md.

## Menjalankan quality gate

Gunakan Node 24 dan pnpm 9.0.0.

```powershell
pnpm install --frozen-lockfile
pnpm db:generate
pnpm typecheck
pnpm lint
pnpm test:cov
pnpm build
pnpm audit --prod --audit-level high
pnpm audit --audit-level high
```

Threshold coverage tetap 70% pada statements, branches, functions, dan lines. Lint tidak lagi memperbaiki source secara diam-diam. API mengaktifkan strict TypeScript serta penolakan explicit any, unsafe argument, dan floating promise.

Pengujian browser menggunakan build production pada port 3100 dan respons API mock yang diberi label di source test. Pengujian ini tidak menggantikan integrasi PostgreSQL.

```powershell
pnpm --filter web exec playwright install chromium
pnpm --filter web test:e2e
```

Di mesin Windows yang telah memiliki Edge, browser yang sama dapat dipakai tanpa mengunduh Chromium:

```powershell
$env:PLAYWRIGHT_EXECUTABLE_PATH='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
pnpm --filter web test:e2e
```

Screenshot berada di [apps/web/test-results/](../../apps/web/test-results/), dan report di [apps/web/playwright-report/](../../apps/web/playwright-report/). Keduanya diabaikan Git. Workflow [CI](../../.github/workflows/ci.yml) menyediakan PostgreSQL test, memeriksa drift migrasi, menjalankan gate, dan menyimpan bukti pengujian. Workflow [security](../../.github/workflows/security.yml) menyiapkan audit dependency, Gitleaks, dan Trivy. Workflow belum dijalankan di GitHub pada sesi ini.

Dependency rentan yang terdampak ditangani melalui pembaruan Next.js 16.4.1, Axios, shadcn yang hanya diperlukan saat build, pembuangan dependency tidak terpakai, dan override transitif dalam major yang sama. Override tercatat pada [package.json](../../package.json); tinjau kembali bila upstream sudah memperbaiki resolusinya. Temuan moderate tetap dicatat pada laporan, bukan disembunyikan melalui pengecualian audit.

## Batas cakupan dan pekerjaan lanjutan

- Perubahan API modul existing membatasi akses dan memperketat kontraknya; bukan implementasi lengkap seluruh modul PRD.
- Generator payroll lama yang menebak gaji dari jabatan dinonaktifkan dengan `PAYROLL_ENGINE_NOT_READY`. Payroll memerlukan sumber gaji sah dan mesin perhitungan pada modulnya sendiri.
- Unggah dokumen karyawan yang sebelumnya hanya menyimpan nama file pada browser tidak lagi mengklaim file tersimpan. Penyimpanan dokumen menunggu modul karyawan.
- Endpoint RBAC enam peran tersedia; workspace khusus seluruh peran dan pengelolaan akun melalui UI menunggu modul berikutnya.
- Bootstrap admin lokal bersifat satu kali melalui [bootstrap-admin.ts](../../packages/database/prisma/bootstrap-admin.ts), membutuhkan variabel registry sementara dan menolak akun existing. Skrip tidak membuat akun contoh dan tidak menerima target database remote.
- Daftar frontend existing mempertahankan pemuatan halaman secara terbatas, maksimal 100 halaman dengan 100 baris per request. Ekspor menolak hasil parsial. Pagination UI dan ekspor server untuk volume besar perlu ditangani pada modul terkait.
- Status selesai penuh modul 0 memerlukan penerapan migrasi PostgreSQL nyata, schema reconciliation, dan integration test Neon. Build/scan container opsional untuk deployment tanpa Docker. Hasil mock atau build tidak membuktikan validasi PostgreSQL tersebut.
