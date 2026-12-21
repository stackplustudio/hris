# Audit database dan backend StackPlus HRIS v2

**15 Desember 2026** · Branch `feat/hris-m1-ui-authentication` · Commit `77e15d74a933e0560c0e286b3a13e0b39001a70f`

**Rekomendasi saya adalah menunda rilis komersial.** Database aplikasi belum cocok dengan kode di branch ini. Setelah skema diselaraskan pun, API belum bisa menghitung gaji, memeriksa radius absensi atau menagih langganan. Dari tujuh FR di [PRD v2.0](./PRD.md#L113), dua berjalan sebagian dan lima belum menjalankan fungsi bisnis yang diminta. Belum ada FR yang memenuhi seluruh skenario backend.

Audit mencakup kode di direktori kerja, migrasi, konfigurasi, pengujian dan skema kedua target Neon. Frontend dan UI di luar cakupan. Status fitur di bawah menggambarkan kode pada database yang sesuai dengan branch. Hasil database aplikasi dibahas terpisah agar hasil tes tidak disalahartikan sebagai kesiapan deploy.

## 1. Yang harus ditangani sebelum deploy

### P0. Database aplikasi masih berbeda dari skema Prisma

Pemeriksaan baca-saja melalui [runner database](./scripts/database.cjs#L150) berhasil terhubung. Prisma melaporkan ketiga migrasi berikut belum tercatat diterapkan pada target aplikasi. Target test memiliki tiga migrasi dan tidak menunjukkan perbedaan skema.

| Migrasi | Hasil perbandingan pada target aplikasi |
|---|---|
| [init_user_table](./packages/database/prisma/migrations/20260715103121_init_user_table/migration.sql) | Tabel historis `User` belum ada. Prisma memetakannya ke `LegacyCoreUser`. Tabel akun HRIS bernama `users` sudah ada. |
| [reconcile_hris_v1](./packages/database/prisma/migrations/20261128000100_reconcile_hris_v1/migration.sql) | Objek seperti `tenants`, `users`, `employees` dan `Payroll` sudah ada, sementara SQL migrasi memuat perintah pembuatan objek tersebut. Menjalankan ulang semua migrasi berisiko gagal di tengah proses. |
| [secure_foundation](./packages/database/prisma/migrations/20261128000200_secure_foundation/migration.sql) | Selisih mencakup `AuthSession`, `PasswordResetToken`, `FINANCE_ADMIN`, `WAITING_HR_APPROVAL`, kolom trial, arsip, nominal Rupiah, indeks dan relasi gabungan per tenant. |

[Login](./apps/api/src/auth/auth.service.ts#L108) membaca kolom akun baru dan membuat sesi. [Registrasi](./apps/api/src/auth/auth.service.ts#L248) menulis tanggal akhir trial. Kedua alur bergantung pada objek yang belum lengkap. [Health check](./apps/api/src/health/health.controller.ts#L13) hanya menjalankan `SELECT 1` sehingga koneksi yang sehat belum menjamin kedua alur berfungsi. Audit tidak menjalankan transaksi bisnis pada database aplikasi.

**Urutan pemulihan yang disarankan**

1. Catat skema aktual dan riwayat migrasi, siapkan cadangan yang bisa dipulihkan, lalu uji pemulihan di lingkungan terisolasi. Pertahankan target test CI yang sudah bersih.
2. Bandingkan definisi tabel, enum, indeks dan foreign key dengan setiap migrasi. Pisahkan objek yang cocok, berbeda dan hilang. Susun baseline hanya untuk perubahan yang terbukti setara. Jangan menandai semua migrasi selesai atau langsung menjalankan `db:push`, reset, maupun deploy ke target aktif.
3. Periksa duplikasi email setelah normalisasi, absensi per hari, saldo cuti, relasi lintas tenant, paket lama dan nominal pecahan. [SQL konversi](./packages/database/prisma/migrations/20261128000200_secure_foundation/migration.sql#L234) menolak nilai tertentu dan mengisi kolom baru. Tinjau hasil konversi `GROWTH` ke `PRO` dan tanggal trial historis sebelum memberlakukan kedaluwarsa.
4. Latih migrasi korektif di salinan terisolasi dan migrasi dari nol di database kosong. Cocokkan jumlah baris dan total Rupiah per tenant/periode sebelum dan sesudah. Uji login, registrasi, pergantian sesi, daftar karyawan dan cuti dengan data sintetis.
5. Setelah latihan dan rencana pemulihan disetujui, tetapkan target migrasi untuk operasi itu saja. Syarat deploy ialah riwayat selaras, `pnpm db:check` tanpa selisih, dan uji alur utama lulus. Jika rekonsiliasi gagal, hentikan peluncuran dan pulihkan versi aplikasi serta database yang kompatibel.

## 2. Pemetaan seluruh skenario PRD

**Sebagian** berarti setidaknya satu bagian alur bisnis sudah bekerja. **Belum** berarti hasil yang diminta belum bisa dihasilkan, sekalipun ada enum, konfigurasi atau endpoint pendukung.

| ID dan prioritas | Bukti di branch | Kekurangan dan kriteria penerimaan |
|---|---|---|
| [FR-001](./PRD.md#L115) P0 · Sebagian | [Registrasi mandiri](./apps/api/src/auth/auth.service.ts#L248) membuat tenant, akun `COMPANY_ADMIN` dan profil admin dalam satu transaksi. Simulasi waktu tetap membuktikan trial 14 hari. Respons berisi pesan login, ID tenant dan subdomain. | [Validasi sesi](./apps/api/src/auth/jwt.strategy.ts#L49) memeriksa tenant aktif dan arsip. Belum ada pemeriksaan masa berlaku untuk transaksi. Uji tepat sebelum, saat dan sesudah kedaluwarsa trial maupun langganan. Tenant kedaluwarsa harus menerima HTTP 402 saat membuat absensi atau payroll, tanpa perubahan data. Pastikan jalur perpanjangan tetap tersedia. |
| [FR-002](./PRD.md#L127) P0 · Sebagian | [Layanan absensi](./apps/api/src/attendances/attendances.service.ts#L39) mencatat masuk, pulang, status dan audit. [DTO](./apps/api/src/attendances/dto/create-attendance.dto.ts#L11) hanya menyediakan lokasi teks opsional. | Belum ada titik kantor, radius, pengukuran jarak, selfie privat, pemeriksaan wajah atau liveness. Uji kedatangan tepat waktu pada 25 m dari kantor dengan radius 50 m menghasilkan `PRESENT`. Pada 120 m harus keluar HTTP 422, kode `OUT_OF_GEOFENCE_RADIUS` dan pesan “Anda berada di luar jangkauan lokasi kantor (120m).” Pastikan tidak ada absensi atau foto yatim setelah penolakan. |
| [FR-003](./PRD.md#L139) P0 · Belum | [Modul API](./apps/api/src/app.module.ts#L37) dan [skema](./packages/database/prisma/schema.prisma) belum memiliki pengajuan lembur, persetujuan atau komponen hasil lembur. | Simpan durasi, jenis hari dan keputusan atasan langsung. Untuk 3 jam hari kerja yang disetujui, hitung `(1,5 + 2 + 2) × gaji pokok / 173`. Dengan gaji Rp8.650.000 hasilnya Rp275.000. Slip harus memuat nilai itu sekali. Pengajuan tertunda dan ditolak tidak dibayar. |
| [FR-004](./PRD.md#L146) P0 · Belum | [Konfigurasi pajak](./apps/api/src/taxes/taxes.service.ts#L21) menyimpan PTKP dasar. [Generate payroll](./apps/api/src/payroll/payroll.service.ts#L68) selalu melempar HTTP 422 `PAYROLL_ENGINE_NOT_READY` setelah pemeriksaan tenant. | Belum ada status PTKP per karyawan, pemetaan A/B/C, tabel TER berversi, bruto, jejak hitung atau rekonsiliasi. Uji Maret TK/0 bruto Rp8.500.000. PRD menyebut 1,5% dan Rp127.500 sebagai ilustrasi. Verifikasi tarif dengan tabel resmi dan kalkulator DJP sebelum menetapkan hasil uji. Desember harus menghitung Pasal 17 setahun dikurangi potongan Januari sampai November. |
| [FR-005](./PRD.md#L158) P0 · Belum | [TaxBpjsConfig](./packages/database/prisma/schema.prisma#L314) hanya memuat dua persentase BPJS dan PTKP. Tidak ada perhitungan iuran di layanan payroll. | Gaji Rp15 juta dengan plafon kesehatan Rp12 juta harus menghasilkan Rp480.000 perusahaan dan Rp120.000 karyawan. Pisahkan bagian pembayar, JKK, JKM, JHT dan JP beserta batas upah dan masa berlaku. Uji nilai di bawah, tepat pada dan di atas plafon. |
| [FR-006](./PRD.md#L165) P1 · Belum | [ClaimStatus](./packages/database/prisma/schema.prisma#L55) tersedia sebagai enum. Belum ada tabel klaim, relasi ke payroll, penyimpanan kuitansi atau API persetujuan. | Uji biaya medis Rp350.000 dengan deskripsi dan bukti. Mulai dari `WAITING_MANAGER_APPROVAL` dan email atasan. Lanjutkan ke `PENDING_FINANCE`, persetujuan Finance dan pembayaran pada siklus terdekat. Simpan kedua keputusan. Uji penolakan dan cegah pencairan ganda saat payroll diulang. |
| [FR-007](./PRD.md#L172) P1 · Belum | [Profil karyawan](./packages/database/prisma/schema.prisma#L119) menyimpan tanggal masuk. Belum ada tanggal berakhir kontrak, penjadwal, notifikasi dalam aplikasi atau pengiriman email. | Jalankan pemeriksaan setiap pukul 00.00 UTC untuk H-30, H-14 dan H-7 sesuai §4. Kirim ke HR tenant terkait melalui kedua kanal. Uji pengulangan job, perubahan tanggal, perpanjangan dan karyawan yang telah keluar. |

## 3. Perubahan skema dan perilaku yang dibutuhkan

[Bagian 6 PRD](./PRD.md#L181) membedakan kebijakan wajib dari contoh model. Perbedaan UUID dan CUID tidak menghalangi alur bisnis. Pertahankan UUID yang dipakai DTO dan foreign key. Berikut perbedaan yang memengaruhi hasil transaksi.

| Area | Kondisi dan dampak | Tindakan |
|---|---|---|
| Isolasi tenant | [AccessService](./apps/api/src/common/access.service.ts#L20) membatasi tenant, profil sendiri dan bawahan langsung. [Migrasi](./packages/database/prisma/migrations/20261128000200_secure_foundation/migration.sql#L202) memasangkan tenant dengan ID relasi inti. Sesi dan reset terhubung melalui user, sedangkan akun platform dapat memiliki tenant kosong. | Pertahankan indeks dengan awalan tenant dan foreign key gabungan pada semua tabel bisnis baru. Uji setiap operasi baca, tulis, ekspor dan job pada dua tenant. Dokumentasikan pengecualian identitas platform dan proses autentikasi global. |
| Paket dan kuota | [Tenant](./packages/database/prisma/schema.prisma#L67) menyimpan paket, representasi lama dan tanggal opsional. [Pembuatan oleh admin platform](./apps/api/src/tenants/tenants.service.ts#L22) memakai default STARTER bila paket kosong. Memilih TRIAL di jalur ini belum menetapkan tanggal akhir. | Satukan aturan trial. Bedakan status masa berlaku dari pilihan paket. Tambahkan batas karyawan per paket, termasuk jalur impor serentak. Nilai 25 pada contoh skema perlu dipetakan ke paket yang sesuai. |
| Karyawan dan departemen | [Employee](./packages/database/prisma/schema.prisma#L119) mewajibkan akun, membolehkan departemen kosong dan memakai status ACTIVE, PROBATION, ON_LEAVE, RESIGNED. [API](./apps/api/src/employees/employees.service.ts#L55) membuat akun, saldo cuti dan audit. Relasi departemen tersedia, tetapi belum ada pengelolaan departemen melalui controller tersendiri. | Tambah kode unik per tenant, NIK terenkripsi, NPWP, PTKP, mulai dan akhir kontrak, gaji pokok integer, bank dan rekening terenkripsi. Indeks kontrak per tenant. Pisahkan jenis hubungan kerja tetap, kontrak, magang dari status aktif atau cuti. Tentukan kapan akun dan departemen wajib saat impor. |
| Nominal | [PayrollComponent](./packages/database/prisma/schema.prisma#L237), [Payroll](./packages/database/prisma/schema.prisma#L269) dan PTKP dasar masih menyimpan Float berdampingan dengan BigInt opsional. [Pembacaan payroll](./apps/api/src/payroll/payroll.service.ts#L57) bisa menghasilkan string atau angka lama. | Rekonsiliasi nilai lama, tetapkan aturan pembulatan per komponen, wajibkan integer Rupiah dan satu format respons. Hapus ketergantungan Float setelah konsumen beralih. Persentase dan koordinat bukan nominal uang. |
| Periode dan publikasi payroll | [Input periode](./apps/api/src/payroll/dto/payroll.dto.ts#L3) berupa teks sepanjang 4 sampai 40 karakter. Keunikan hanya pada karyawan dan teks periode. “2026-03” dan “Maret 2026” dapat merujuk bulan yang sama. Status hanya DRAFT dan PAID. [Daftar slip pribadi](./apps/api/src/payroll/payroll.service.ts#L38) belum memfilter publikasi. | Petakan periode lama ke tahun dan bulan 1–12, tinjau benturan, lalu wajibkan keunikan tenant, karyawan, tahun dan bulan. Simpan rincian komponen, versi tarif, keputusan final, waktu publikasi dan pembayaran serta referensi PDF. Uji bahwa draf belum tampil sebagai slip. |
| Arsip | Skema memiliki `deletedAt` pada Employee, Attendance, LeaveRequest dan Payroll. Layanan karyawan, absensi dan cuti mengarsipkan record. Payroll memfilter arsip saat membaca. Claim belum ada. Keunikan absensi per hari tetap mencakup arsip. | Tambah arsip klaim dan kebijakan koreksi absensi. Uji pencatatan ulang setelah arsip, pemulihan dan riwayat payroll setelah karyawan keluar. Pertahankan satu catatan aktif untuk satu tanggal kerja. |
| Waktu dan shift | [Absensi](./apps/api/src/attendances/attendances.service.ts#L49) memakai tanggal UTC untuk karyawan dan batas tetap 09.15 WIB. [Rekap](./apps/api/src/dashboard/dashboard.service.ts#L14) juga memakai hari UTC. Pada simulasi 15 Desember 2026 pukul 01.00 WIB, service mengirim tanggal **14 Desember** ke Prisma. | Simpan waktu kejadian dalam UTC. Hitung tanggal kerja menurut zona kantor dan shift, termasuk lintas tengah malam. Tambah shift pagi, tengah, malam, fleksibel, penugasan, tukar shift, toleransi, menit terlambat dan status ON_LEAVE serta HOLIDAY. Uji pergantian hari WIB, WITA dan WIT. |

## 4. Hak akses dan cakupan bisnis di luar tujuh FR

[Enam peran](./packages/database/prisma/schema.prisma#L14) sudah dikenal oleh [RolesGuard](./apps/api/src/auth/guards/roles.guard.ts#L8). HR_ADMIN dipetakan ke HR_STAFF di PostgreSQL. [Validasi global](./apps/api/src/configure-app.ts#L48) menggunakan class-validator dan menolak field yang tidak dikenal. Setiap input baru perlu melalui DTO, service dan skema.

| Peran menurut [PRD §3](./PRD.md#L65) | Alur yang ada | Pekerjaan tersisa |
|---|---|---|
| SUPER_ADMIN | [Kelola tenant](./apps/api/src/tenants/tenants.controller.ts#L17), lihat paket dan tanggal. | Monitoring lisensi, tenant berbayar, MRR, retensi dan performa global. |
| COMPANY_ADMIN | Kelola karyawan, [peran akun](./apps/api/src/users/users.service.ts#L50), cuti dan permintaan generate. | Pengelolaan langganan dan persetujuan akhir payroll yang tercatat. |
| HR_ADMIN | CRUD karyawan, [impor hingga 100 per permintaan](./apps/api/src/employees/dto/bulk-employees.dto.ts#L18), [persetujuan cuti tingkat dua](./apps/api/src/leaves/leaves.service.ts#L148), konfigurasi pajak. | Jam kerja, shift, kalkulasi gaji dan pengelolaan kontrak. Uji kuota ketika dua impor berjalan bersamaan. |
| FINANCE_ADMIN | [Baca payroll](./apps/api/src/payroll/payroll.controller.ts#L8) dan [konfigurasi pajak](./apps/api/src/taxes/taxes.controller.ts#L8). | Validasi pencairan, persetujuan klaim dan laporan PPh 21 serta BPJS. |
| MANAGER | Cakupan diri dan bawahan langsung, absensi tim dan persetujuan cuti tingkat pertama. | Persetujuan lembur dan klaim bawahan. Uji keputusan oleh atasan yang tepat dan larangan persetujuan sendiri. |
| EMPLOYEE | Absensi, cuti dan daftar payroll pribadi berdasarkan ID karyawan. | Bukti selfie, klaim, permintaan lembur, tukar shift dan unduhan slip terbit milik sendiri. |

**Billing dan integrasi.** Belum ditemukan pencatatan invoice, transaksi Midtrans Snap/Core API, notifikasi pembayaran atau perpanjangan. Rancang siklus tagihan per metode VA, QRIS dan kartu. Konfirmasi kemampuan pembayaran berulang tiap kanal di sandbox. Bedakan tagihan baru yang memerlukan tindakan pelanggan dari pendebitan otomatis. Uji pembayaran berhasil, tertunda, gagal, kedaluwarsa dan notifikasi berulang tanpa menggandakan masa aktif.

**Dokumen dan pembayaran.** Belum ditemukan alur unggah privat, pembuatan PDF ber-PIN, URL bertanda tangan 15 menit, pengiriman Resend untuk aktivasi, slip dan pengingat, atau ekspor BCA KlikBCA Bisnis/Payroll, Mandiri MCM dan CSV universal. Uji kesamaan total ekspor dengan payroll yang disetujui. Verifikasi enkripsi saat tersimpan untuk NIK, rekening dan slip dengan bukti konfigurasi penyedia serta implementasi aplikasi. Audit ini tidak menyimpulkan kepatuhan UU PDP dari kode saja. Flip bersifat opsional untuk Enterprise.

**Siklus karyawan dan kinerja.** [Arsip karyawan](./apps/api/src/employees/employees.service.ts#L183) menandai RESIGNED, menonaktifkan pengguna dan mencabut sesi. Belum ada evaluasi probation, proses resign, serah terima aset dan penerbitan paklaring. [Target kinerja](./apps/api/src/performance/performance.service.ts#L52) mendukung objektif dan skor. [Periode](./apps/api/src/performance/dto/performance.dto.ts#L14) masih teks bebas. Tambahkan periode triwulanan yang konsisten dan riwayat catatan 1-on-1. Fitur ini masuk §4 meski tidak mendapat FR terpisah.

**Batas rilis.** WhatsApp masih usulan CR-001. Mesin sidik jari fisik, payroll lintas negara dan buku besar penuh dikecualikan sesuai [§4](./PRD.md#L106). Ketiadaan fitur itu tidak menghambat rilis v2.

## 5. Environment dan keputusan integrasi

Sebelas nama variabel yang terisi di file lokal sudah tercakup dalam [.env.example](./.env.example). Konfigurasi lokal lulus [validator API](./apps/api/src/config/environment.ts#L2). Audit tidak mengubah nilai lokal. Enam tambahan [PRD §7.2](./PRD.md#L421) kini tercantum di contoh. API belum membaca keenamnya, sehingga mengisi kunci saja belum mengaktifkan fitur.

| Kapan diperlukan | Variabel dan aturan |
|---|---|
| API saat ini | Wajib mengisi `NODE_ENV`, `FRONTEND_URL`, `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_EXPIRES_IN` dan `JWT_REFRESH_EXPIRES_IN`. `PORT` default 3001. Durasi dalam detik dihitung validator. `NEXT_PUBLIC_API_URL` adalah alamat publik untuk proxy web. |
| Operasi database | `PROTECTED_DATABASE_TARGETS` memuat target yang dilindungi. `DB_MIGRATION_TARGET` hanya untuk migrasi aplikasi setelah peninjauan. `BOOTSTRAP_ADMIN_EMAIL` dan `BOOTSTRAP_ADMIN_PASSWORD` hanya untuk [bootstrap lokal](./packages/database/prisma/bootstrap-admin.ts#L6). |
| Pengujian terpisah | Gunakan [.env.test.example](./.env.test.example) untuk `TEST_DATABASE_URL`, `TEST_DIRECT_URL` dan `TEST_DATABASE_TARGET`. [Runner](./scripts/database.cjs#L34) memeriksa identitas target sebelum tes integrasi. |
| Midtrans | `MIDTRANS_SERVER_KEY` tetap di server, `MIDTRANS_CLIENT_KEY` untuk Snap, `MIDTRANS_IS_PRODUCTION=false` untuk sandbox. Saat integrasi dibuat, parse nilai flag secara eksplisit agar string `false` tetap bermakna salah. |
| Storage dan email | `STORAGE_BUCKET_PRIVATE` menamai bucket privat. `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY` dan `STORAGE_SECRET_KEY` adalah usulan opsional untuk koneksi kompatibel S3. Pilih R2 atau Supabase sebelum menetapkan konfigurasi wajib. `RESEND_API_KEY` perlu disertai alamat pengirim terverifikasi, misalnya melalui `EMAIL_FROM`. |
| Enkripsi | `PAYROLL_ENCRYPTION_KEY` memerlukan 32 byte acak dalam 64 karakter heksadesimal. Pisahkan dari JWT, simpan versi kunci bersama data terenkripsi dan uji pembacaan data lama saat rotasi. |

**Perbedaan yang perlu disepakati**

- [PRD §8.2](./PRD.md#L443) menyebut port pooled 6543. [Aturan koneksi](./packages/database/test-safety.ts#L44) menerima Neon port 5432 dan mewajibkan endpoint pooled serta direct pada identitas yang sama. Contoh mempertahankan 5432 sesuai koneksi yang berhasil diuji. Perbarui spesifikasi sebelum mengubah port atau beralih ke penyedia alternatif.
- PRD mencontohkan `POST /attendance`. [Controller](./apps/api/src/attendances/attendances.controller.ts#L18) memakai `POST /attendances`. Tetapkan kontrak yang sama untuk dokumentasi dan tes HTTP 402 serta 422. Jangan mengubah rute aktif tanpa rencana kompatibilitas.
- Sepakati kapan shift malam dianggap satu hari kerja, kapan slip dipublikasikan, bagaimana menangani karyawan tanpa atasan, dan aturan pembulatan. Tim payroll perlu mengesahkan sumber tarif, contoh hasil resmi dan tanggal efektif sebelum penghitungan dipakai membayar gaji.

## 6. Hasil verifikasi

Codebase Memory MCP mengindeks ulang proyek `web-hris-studio` pada 15 Desember 2026. Audit menelusuri pemanggil dan dependensi registrasi, absensi, pembatasan karyawan dan generate payroll. Pemeriksaan langsung mencakup modul, controller, DTO, service, skema, SQL migrasi, skrip dan workflow. Parser hanya membaca sebagian skema Prisma, migrasi terakhir dan tes integrasi. Audit memeriksa bagian tersebut langsung dari sumber. Temuan “belum” berlaku untuk branch ini. Konfigurasi layanan di luar repository tidak dinilai.

| Pemeriksaan yang dijalankan | Hasil |
|---|---|
| `pnpm db:validate`, `pnpm --filter api typecheck`, `pnpm --filter api build` | Lulus. Validasi Prisma memeriksa definisi skema. |
| `node --test scripts/database.test.cjs` | 9 dari 9 lulus. |
| `pnpm --filter api test:cov` | 17 suite, 274 dari 274 tes lulus. Seluruh API mencapai 93,88% baris dan 84,31% cabang. Folder payroll mencapai 97,14% baris dan 76,92% cabang. |
| `node scripts/database.cjs check` | Gagal pada target aplikasi. Tiga migrasi tertunda dan skema berbeda, seperti dijelaskan di bagian 1. |
| `node scripts/database.cjs check:test` | Lulus. Prisma tidak menemukan selisih pada target test. |
| `node scripts/database.cjs integration` | [10 dari 10 tes](./apps/api/test/app.e2e-spec.ts#L128) lulus pada PostgreSQL test. Cakupan meliputi koneksi, peran, pemisahan tenant, relasi dan logout. Tes membuat serta membersihkan data sintetis di target test. |
| Simulasi di memori | Jam tetap dan pengganti Prisma mengonfirmasi trial 14 hari, peran admin serta perbedaan tanggal absensi. Simulasi ini belum menjadi tes regresi permanen. |
| Contoh konfigurasi | Parser Node menemukan 17 nama aktif tanpa duplikat. Contoh lolos pemeriksaan format dengan dua rahasia JWT sementara. Pengujian ini tidak menghubungi provider dengan nilai contoh. |

**Cakupan payroll belum memenuhi bukti yang diminta PRD.** [Tes HTTP](./apps/api/test/security.http-spec.ts#L515) justru memastikan generate ditolak. [Tes nominal](./apps/api/src/common/domain-services.spec.ts#L35) memeriksa pembacaan BigInt. [Jest](./apps/api/package.json) menetapkan ambang global 70%. Belum ada modul hitung yang bisa dinilai terhadap target di atas 90% untuk masing-masing PPh 21, BPJS dan lembur.

[CI](./.github/workflows/ci.yml), [workflow Gitleaks dan Trivy](./.github/workflows/security.yml) serta [container NestJS](./apps/api/Dockerfile) tersedia. Audit tidak menjalankan workflow remote, deploy Railway, pengujian provider, validasi DJP, k6 atau UAT. Hasil tersebut belum bisa dinyatakan lulus.

## 7. Urutan implementasi dan syarat selesai

Urutan ini mengikuti [milestone PRD](./PRD.md#L453) dengan satu tahap pemulihan sebelum M1. Tim dapat mengembangkan kalkulator murni setelah aturan angka disepakati. Integrasi payroll menunggu data gaji dan hasil lembur yang sudah disetujui.

| Urutan | Pekerjaan | Bukti untuk menutup tahap |
|---|---|---|
| 0 · Pemulihan database | Jalankan rencana bagian 1. Jadikan pemeriksaan riwayat dan selisih skema sebagai syarat deploy. | Migrasi dari nol dan dari kondisi lama lulus di lingkungan terpisah. Total historis cocok, pemulihan teruji, target aplikasi sesuai skema. |
| M1 · Tenant dan data inti | Lengkapi profil karyawan, kontrak dan nominal. Tambah status langganan, kuota, invoice, Midtrans dan metrik lisensi. Siapkan enkripsi, storage privat dan email aktivasi. | FR-001 lulus di PostgreSQL, termasuk waktu kedaluwarsa, kuota dan perpanjangan sandbox. Registrasi gagal tidak meninggalkan tenant tanpa admin. Impor pertama terukur kurang dari 10 menit sejak registrasi. |
| M2 · Absensi dan lembur | Tambah lokasi kantor, shift, penugasan, pertukaran, tanggal kerja, selfie dan lembur. Tentukan bukti liveness yang diterima. | FR-002 dan FR-003 lulus termasuk batas radius, pergantian hari, jam pulang, pertukaran yang bentrok dan persetujuan atasan. Uji beban absensi dengan selfie mencapai p95 di bawah 400 ms. |
| M3 · Payroll | Simpan versi tarif dan rincian hitung. Buat draf per periode, persetujuan final perusahaan, validasi Finance, publikasi, PDF, ekspor bank dan laporan. Kunci hasil yang sudah final. | FR-004 dan FR-005 serta integrasi lembur lulus. Hasil cocok dengan contoh resmi yang disahkan. Cakupan unit tiap kalkulator di atas 90%. Hitung 100 karyawan kurang dari 5 detik. Uji PIN, kedaluwarsa URL 15 menit, nominal ekspor dan pengulangan proses. |
| M4 · Klaim, kontrak dan kinerja | Hubungkan bukti klaim dan persetujuan ke payroll. Tambahkan jadwal PKWT, notifikasi, probation, offboarding, paklaring, OKR dan 1-on-1. | FR-006 dan FR-007 lulus dari API sampai database dan kanal notifikasi. Ulangi job dan payroll tanpa pembayaran atau pengingat ganda. Uji perpindahan kuartal dan penutupan hubungan kerja. |
| M5 · Kesiapan operasional | Uji ulang tiap peran dan tenant, jalankan CI, pengukuran beban dan UAT staging bersama tiga mitra. | Lampirkan bukti CI dan hasil k6 p95 di bawah 300 ms untuk skenario M5 yang disepakati. Laporkan absensi selfie terpisah menurut §8.1. Dapatkan persetujuan mitra untuk absensi, angka slip dan otorisasi akhir. |

**Sesudah rilis.** Ukur waktu rekap bulanan terhadap target kurang dari 30 menit. Catat tenant aktif berbayar, MRR dan retensi agar target [§1.3](./PRD.md#L38) dapat dinilai pada waktunya. Tetapkan penanggung jawab dukungan 60 hari kalender dan pembaruan formula regulasi sesuai [§10.2](./PRD.md#L474). Simpan hasil historis agar perubahan tarif tidak mengubah slip lama.
