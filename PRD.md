# 📋 Product Requirements Document (PRD) — StackPlus HRIS v2 (Commercial Edition)

> **Status Dokumen**: Active Master Blueprint · **Versi**: v2.0 (Commercial Ready) · **Terakhir Diperbarui**: 22 November 2026  
> **Referensi Standar**: `docs/prd-template.md`, `docs/ui.md` (UI System V3), `docs/database-standards.md`, `docs/security-rules.md`  
> **Konteks**: Ekstensi komersial dari MVP v1.0 yang sudah selesai diimplementasikan. Dokumen ini mendefinisikan spesifikasi lengkap agar StackPlus HRIS siap dipasarkan secara massal (B2B SaaS) untuk startup, agensi kreatif, dan UMKM berkembang di Indonesia.

---

# PRD — StackPlus HRIS: Smart & Modern HR SaaS for Growing Teams

| Parameter | Data Proyek |
|---|---|
| **Produk** | StackPlus HRIS (SaaS B2B Multi-Tenant) |
| **Pemilik Produk** | StackPlus Studio (Product Studio Initiative) |
| **Versi PRD** | v2.0 (Commercial Edition) |
| **Status** | Disetujui untuk Pengembangan (Approved) |
| **Lead Architect** | Budi Cahyono (Senior Architect & Founder) |
| **Engineering Team** | Core Engine Fullstack Team |
| **Target Peluncuran Pasar** | Q1 2027 (Komersial Terbuka) |

---

## 1. Value & Tujuan Bisnis (Why & Value)

### 1.1 Problem Statement
1. **Kompleksitas & Regulasi Pajak Baru Indonesia:** Aturan baru PPh 21 menggunakan mekanisme **Tarif Efektif Rata-rata (TER)** per PP 58/2023 & PMK 168/2023 serta integrasi iuran BPJS (Kesehatan & Ketenagakerjaan) membuat bisnis kecil rentan salah hitung denda pajak bila masih menggunakan spreadsheet manual.
2. **Software Korporat yang Kaku & Mahal:** Pemain lama (Talenta/Mekari, Gadjian, LinovHR) menuntut proses penjualan lambat (*sales call/demo required*), kontrak tahunan mahal, dan antarmuka (*UI/UX*) bertumpuk yang membingungkan bagi tim beranggotakan 5–150 orang.
3. **Absensi Curang & WFH Tidak Terpantau:** Maraknya titip absen, fake GPS, dan sulitnya memonitor tim kerja remote/hybrid (agensi kreatif dan software house).
4. **Alur Klaim & Lembur Berantakan:** Pengajuan reimburse via WhatsApp dan bukti struk fisik yang hilang memicu keterlambatan tutup buku bulanan.

### 1.2 Solusi Produk
StackPlus HRIS v2 menghadirkan platform **SaaS HR modern, self-serve, dan berorientasi efisiensi tinggi** yang dirancang dengan:
* **Zero-Setup Compliance:** Mesin otomatisasi PPh 21 TER 2024 dan BPJS resmi siap pakai tanpa perlu konfigurasi rumit.
* **Smart Attendance with Anti-Fraud:** Geofencing GPS terverifikasi + selfie photo liveness.
* **Modern Employee Self-Service (ESS):** Portal mobile-first dengan akses 2-klik untuk absensi, pengajuan cuti, klaim reimburse, dan slip gaji ber-PIN.
* **Self-Serve Subscription SaaS:** Onboarding 10 menit, uji coba gratis 14 hari, dan penagihan kartu kredit/QRIS/Virtual Account terintegrasi otomatis.

### 1.3 Business Metric (Target Keberhasilan Komersial)
* **Waktu Onboarding Tenant:** < 10 menit sejak pendaftaran akun hingga import karyawan pertama selesai.
* **Akurasi Penggajian:** 100% presisi perhitungan PPh 21 TER dan BPJS tervalidasi kalkulator resmi DJP.
* **Reduksi Beban Operasional Admin:** Menurunkan waktu rekap absensi & payroll dari rata-rata 3 hari menjadi < 30 menit per bulan.
* **Target Finansial (Tahun Pertama Komersial):**
  * 50 Tenant aktif berbayar dalam 6 bulan pertama.
  * *Monthly Recurring Revenue* (MRR) mencapai Rp 50.000.000 pada bulan ke-9.
  * Tingkat retensi bulanan (*Tenant Monthly Retention*) > 92%.

---

## 2. Karakter Produk & Parameter UI (Sesuai `docs/ui.md`)

*StackPlus HRIS mengadopsi UI System V3 dengan karakter khusus HRIS: Terstruktur, cepat dipindai, minim klik pada tugas rutin, dan ramah sentuhan mobile.*

| Parameter UI | Spesifikasi Standar | Catatan & Penerapan di Kode |
|---|---|---|
| **Karakter Produk** | **HRIS** (Human Resources Information System) | Tata letak fungsional, hierarki data jelas, minim distraksi visual. |
| **Kepadatan Tampilan (Density)** | *Comfortable* (Standar) & *Compact* (Tabel Payroll/Absensi) | Halaman detail dan form memakai *Comfortable*; tabel rekap massal memakai *Compact* (`text-compact` 13px). |
| **Lebar Kontainer Utama** | Wide (1280px) & Extra-Wide (1440px) | Layout dashboard menggunakan Wide; tabel payroll dan rekap bulanan dapat meluas hingga 1440px / Fluid dengan horizontal scroll aman. |
| **Sidebar Navigation** | Desktop: Expanded (240px) / Collapsed (72px). Mobile: Drawer (280px) | Item menu 40px, ikon 20px, state active menggunakan `brand-primary-soft` dan teks `brand-primary`. |
| **Target Perangkat Utama** | Admin: Desktop First. Portal ESS (Karyawan): Mobile-First | Portal karyawan dioptimalkan untuk layar ponsel 375px–430px dengan target sentuh tombol minimal 44×44px. |
| **Dukungan Tema** | Light Mode Resmi (Standar V3) | Menggunakan `--brand-background: #FCFBF6`, `--brand-surface: #FDFBF7`, dan border `brand-line: #EAE5D9`. |
| **Desain Token Wajib** | Font Inter (400, 500, 600), radius 12px (Button/Card) & 8px (Input), Umpan balik `react-hot-toast`. Dilarang `alert()` browser. |

---

## 3. Matriks Pengguna & Hak Akses (RBAC)

*Pemisahan peran berjenjang (*multi-role*) terlindungi secara ketat melalui `RolesGuard` dan filter `tenantId`.*

| Peran (Role) | Deskripsi Pengguna | Akses Route Frontend | Hak Akses Data Backend |
|---|---|---|---|
| **SUPER_ADMIN** | Tim Internal StackPlus Studio | `/superadmin/*` | Manajemen seluruh tenant platform, monitoring lisensi SaaS, metrik performa global. |
| **COMPANY_ADMIN** | C-Level / Pemilik Perusahaan Klien | `/dashboard/*`, `/settings/billing` | Akses penuh seluruh modul tenant, otorisasi payroll final, pengaturan langganan SaaS. |
| **HR_ADMIN** | Spesialis HR & Personalia | `/dashboard/*` (kecuali billing SaaS) | CRUD data karyawan, approval cuti level-2, kelola jam kerja, proses kalkulasi payroll. |
| **FINANCE_ADMIN** | Tim Keuangan / Akuntansi | `/dashboard/payroll/*`, `/dashboard/claims/*` | Validasi disbursement gaji, approval reimburse, unduh laporan PPh 21 & BPJS. |
| **MANAGER** | Head of Department / Atasan Langsung | `/dashboard/team/*`, `/portal/*` | Approval cuti & lembur tim bawahan (Level 1), pemantauan absensi divisi langsung. |
| **EMPLOYEE** | Karyawan Reguler | `/portal/*` (Mobile ESS) | Check-in/out GPS selfie, pengajuan cuti & reimburse pribadi, unduh slip gaji sendiri (`assertSelfOrAdmin`). |

---

## 4. Ruang Lingkup Produk (Scope Boundary)

### In-Scope (Fitur Baru Komersial v2.0)
1. **SaaS Multi-Tenant & Subscription Engine:**
   - Self-serve registration, free trial 14 hari, tiering (Starter, Pro, Enterprise).
   - Integrasi payment gateway (Midtrans Snap & Core API) untuk auto-renewal via VA/QRIS/CC.
2. **Smart Attendance & Shift Management:**
   - Geofencing GPS radius kantor + Face Photo Selfie validation.
   - Manajemen Multi-Shift (Pagi, Mid, Malam, Fleksibel) dan alur tukar shift (*Shift Swap*).
   - Pengajuan lembur otomatis sesuai perhitungan Depnaker (PP 35/2021).
3. **Kepatuhan Pajak & Penggajian Indonesia (Indonesian Statutory Payroll):**
   - Perhitungan **PPh 21 TER 2024** (Kategori A, B, C untuk Jan–Nov, dan Pasal 17 untuk Des).
   - Perhitungan **BPJS Ketenagakerjaan** (JKK, JKM, JHT, JP dengan batas upah tertinggi).
   - Perhitungan **BPJS Kesehatan** (4% perusahaan, 1% karyawan dengan batas upah Rp 12.000.000).
   - Generate Slip Gaji PDF ber-PIN (keamanan finansial).
   - Export format Bank Transfer (BCA KlikBCA Bisnis/Payroll, Mandiri MCM, CSV Universal).
4. **Manajemen Klaim & Reimbursement:**
   - Pengajuan biaya dinas, medis, makan lembur dengan lampiran struk/kuitansi digital.
   - Alur persetujuan 2 tingkat (Manager → Finance) dan opsi pencairan langsung di slip gaji.
5. **Lifecycle Karyawan Lengkap:**
   - Notifikasi otomatis masa berakhir kontrak PKWT (H-30, H-14, H-7).
   - Alur evaluasi masa percobaan (*Probation Review*).
   - Alur *Offboarding* / Resign, serah terima aset, dan generate Surat Keterangan Kerja (Paklaring) otomatis.
6. **Performance & OKR Ringan:**
   - Pelacak target objektif (OKR/KPI) triwulanan dan catatan review berkala 1-on-1.

### Out-of-Scope (Fase Berikutnya / v3.0)
* Integrasi mesin sidik jari fisik (biometrik hardware on-premise).
* Payroll multi-negara (di luar yurisdiksi Republik Indonesia).
* Sistem Akuntansi Double-Entry penuh (buku besar/GL terintegrasi langsung).

---

## 5. Spesifikasi Fitur & Acceptance Criteria (BDD)

### FR-001: Pendaftaran Mandiri Tenant & Manajemen Langganan (SaaS Engine)
* **Prioritas**: Must Have (P0)
* **Kriteria Pengujian (Acceptance Criteria)**:
  * **Skenario 1 (Pendaftaran Tenant Baru & Trial 14 Hari)**:
    * *Given* calon klien mengisi nama perusahaan `"PT Maju Bersama"`, subdomain `"majubersama"`, email admin, dan password.
    * *When* tombol "Mulai Uji Coba Gratis" diklik.
    * *Then* backend membuat record `Tenant` baru, inisiasi skema database dengan `tenantId` terisolasi, mengaktifkan status `TRIAL` (berakhir 14 hari ke depan), menyetel role `COMPANY_ADMIN`, dan mengarahkan ke onboarding wizard.
  * **Skenario 2 (Langganan Berakhir & Proteksi Akses)**:
    * *Given* tenant dengan status `EXPIRED` mencoba mengakses endpoint pembuatan transaksi (`POST /attendance` atau `POST /payroll/generate`).
    * *When* request dikirimkan.
    * *Then* API menolak dengan status HTTP 402 Payment Required dan menampilkan banner upgrade langganan pada frontend.

### FR-002: Absensi Geofencing GPS & Verifikasi Selfie (Smart Attendance)
* **Prioritas**: Must Have (P0)
* **Kriteria Pengujian**:
  * **Skenario 1 (Check-in Valid di Dalam Radius Kantor)**:
    * *Given* koordinat GPS karyawan berada 25 meter dari titik kantor (radius toleransi 50 meter) dan mengambil foto selfie via webcam/kamera HP.
    * *When* karyawan menekan tombol "Check In Sekarang".
    * *Then* foto diunggah ke storage aman, lokasi tervalidasi, absensi tersimpan dengan status `PRESENT`, dan toast hijau `"Absensi masuk berhasil tercatat"` ditampilkan.
  * **Skenario 2 (Gagal - Di Luar Radius Geofence)**:
    * *Given* koordinat GPS karyawan berada 120 meter dari titik kantor yang ditentukan.
    * *When* karyawan menekan tombol "Check In Sekarang".
    * *Then* API menolak dengan HTTP 422 Unprocessable Entity (`OUT_OF_GEOFENCE_RADIUS`) dan menampilkan pesan: `"Anda berada di luar jangkauan lokasi kantor (120m)."`

### FR-003: Alur Lembur Sesuai Aturan PP 35/2021
* **Prioritas**: Must Have (P0)
* **Kriteria Pengujian**:
  * *Given* karyawan mengajukan lembur hari kerja selama 3 jam yang telah disetujui Manager.
  * *When* modul payroll menghitung upah lembur.
  * *Then* sistem mengalkulasi: Jam pertama = $1.5 \times (1/173 \times \text{Gaji Pokok})$, Jam ke-2 dan ke-3 = $2 \times (1/173 \times \text{Gaji Pokok})$, lalu memasukkannya ke komponen tunjangan lembur di slip gaji.

### FR-004: Mesin Otomatisasi Pajak PPh 21 TER (Tarif Efektif Rata-Rata) 2024
* **Prioritas**: Must Have (P0)
* **Kriteria Pengujian**:
  * **Skenario 1 (Masa Pajak Januari - November via Tabel TER)**:
    * *Given* karyawan status PTKP `TK/0` (Kategori TER A) dengan penghasilan bruto Rp 8.500.000 pada bulan Maret.
    * *When* kalkulasi payroll dijalankan.
    * *Then* sistem mencocokkan tarif TER Kategori A (misal 1.5%), memotong PPh 21 sebesar $1.5\% \times \text{Rp } 8.500.000 = \text{Rp } 127.500$, dan mencatat rincian perhitungannya pada log slip gaji.
  * **Skenario 2 (Masa Pajak Desember / Rekonsiliasi Tahunan)**:
    * *Given* periode payroll adalah bulan Desember.
    * *When* perhitungan PPh 21 dijalankan.
    * *Then* sistem menghitung total PPh 21 setahun penuh menggunakan tarif progresif Pasal 17 UU HPP, dikurangi akumulasi PPh 21 yang sudah dipotong dari Januari s.d. November.

### FR-005: Perhitungan Otomatis Iuran BPJS Ketenagakerjaan & Kesehatan
* **Prioritas**: Must Have (P0)
* **Kriteria Pengujian**:
  * *Given* karyawan tetap dengan gaji pokok Rp 15.000.000 (melebihi batas upah maksimal BPJS Kesehatan Rp 12.000.000).
  * *When* sistem menghitung iuran BPJS Kesehatan.
  * *Then* iuran dihitung dari basis batas maksimal: Bagian Perusahaan = $4\% \times \text{Rp } 12.000.000 = \text{Rp } 480.000$, Bagian Karyawan = $1\% \times \text{Rp } 12.000.000 = \text{Rp } 120.000$ (terpotong di slip gaji).

### FR-006: Pengajuan & Alur Approval Reimbursement
* **Prioritas**: Should Have (P1)
* **Kriteria Pengujian**:
  * *Given* karyawan mengunggah struk biaya medis sebesar Rp 350.000 dengan deskripsi kuitansi dokter.
  * *When* diajukan ke sistem.
  * *Then* status klaim menjadi `WAITING_MANAGER_APPROVAL`, notifikasi email terkirim ke atasan langsung, dan setelah disetujui Finance, dana dapat ditandai dicairkan pada siklus gaji terdekat.

### FR-007: Pengingat Otomatis Berakhirnya Kontrak Karyawan (PKWT)
* **Prioritas**: Should Have (P1)
* **Kriteria Pengujian**:
  * *Given* karyawan kontrak memiliki masa berakhir kerja pada 30 hari ke depan.
  * *When* cron job harian sistem berjalan pukul 00:00 UTC.
  * *Then* sistem membuat notifikasi in-app dan email ke HR Admin bahwa kontrak karyawan tersebut butuh perpanjangan atau persiapan evaluasi.

---

## 6. Kebijakan & Rancangan Database (`docs/database-standards.md`)

### 6.1 Keputusan Arsitektur Data
* **Konvensi Skema**: Menggunakan `PascalCase` model tunggal, `camelCase` field, dengan relasi eksplisit.
* **Isolasi Multi-Tenant Mutlak**: Setiap entitas bisnis memiliki kolom `tenantId String` terindeks. Setiap query wajib memfilter `where: { tenantId }`.
* **Kebijakan Penghapusan Data (Soft Delete)**:
  * Model `Employee`, `Payroll`, `LeaveRequest`, `Claim`, dan `Attendance` **WAJIB** menerapkan soft delete (`deletedAt DateTime?`).
  * Token verifikasi sementara dan audit log lama (> 2 tahun) dapat dihapus permanen (*hard delete*).
* **Mata Uang & Waktu**:
  * Semua komponen gaji, tunjangan, potongan, plafon BPJS, dan reimburse disimpan dalam satuan integer Rupiah bulat (`Int`/`BigInt`). Dilarang keras tipe `Float`.
  * Waktu disimpan dalam format UTC (`DateTime`). Tampilan zona waktu diatur otomatis ke WIB/WITA/WIT pada antarmuka.

### 6.2 Prisma Schema Preview (Entitas Inti Tambahan)

```prisma
// Entitas Penyewa Platform (Multi-Tenant)
model Tenant {
  id              String         @id @default(cuid())
  name            String
  subdomain       String         @unique
  plan            SubscriptionPlan @default(TRIAL)
  trialEndsAt     DateTime
  subscriptionEnd DateTime?
  maxEmployees    Int            @default(25)
  isActive        Boolean        @default(true)
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt

  users           User[]
  employees       Employee[]
  departments     Department[]
  attendances     Attendance[]
  leaveRequests   LeaveRequest[]
  payrolls        Payroll[]
  claims          Claim[]
  shifts          Shift[]

  @@index([subdomain])
}

enum SubscriptionPlan {
  TRIAL
  STARTER
  PRO
  ENTERPRISE
}

// Profil Lengkap Karyawan
model Employee {
  id                String            @id @default(cuid())
  tenantId          String
  userId            String?           @unique
  employeeCode      String            // NIK Karyawan
  fullName          String
  idCardNumber      String?           // NIK KTP (Enkripsi)
  taxNumber         String?           // NPWP
  ptkpStatus        PtkpStatus        @default(TK_0)
  employmentStatus  EmploymentStatus  @default(PROBATION)
  contractStart     DateTime
  contractEnd       DateTime?         // Alert PKWT
  baseSalary        BigInt            // Rupiah bulat
  bankName          String?
  bankAccountNumber String?
  departmentId      String
  position          String
  managerId         String?
  deletedAt         DateTime?
  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  tenant            Tenant            @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  user              User?             @relation(fields: [userId], references: [id], onDelete: SetNull)
  department        Department        @relation(fields: [departmentId], references: [id])
  manager           Employee?         @relation("ManagerSubordinates", fields: [managerId], references: [id])
  subordinates      Employee[]        @relation("ManagerSubordinates")
  attendances       Attendance[]
  leaveRequests     LeaveRequest[]
  payrolls          Payroll[]
  claims            Claim[]

  @@unique([tenantId, employeeCode])
  @@index([tenantId, departmentId])
  @@index([tenantId, contractEnd])
}

enum PtkpStatus {
  TK_0 // TER Kategori A
  TK_1 // TER Kategori A
  K_0  // TER Kategori A
  TK_2 // TER Kategori B
  K_1  // TER Kategori B
  TK_3 // TER Kategori B
  K_2  // TER Kategori B
  K_3  // TER Kategori C
}

enum EmploymentStatus {
  PERMANENT
  CONTRACT
  PROBATION
  INTERN
  RESIGNED
}

// Absensi Pintar dengan Geofencing & Foto
model Attendance {
  id              String            @id @default(cuid())
  tenantId        String
  employeeId      String
  date            DateTime          @db.Date
  checkIn         DateTime?
  checkOut        DateTime?
  checkInLat      Float?
  checkInLng      Float?
  checkInPhotoUrl String?
  status          AttendanceStatus  @default(PRESENT)
  isLate          Boolean           @default(false)
  lateMinutes     Int               @default(0)
  shiftId         String?
  notes           String?
  deletedAt       DateTime?
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  tenant          Tenant            @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  employee        Employee          @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  shift           Shift?            @relation(fields: [shiftId], references: [id])

  @@unique([tenantId, employeeId, date])
  @@index([tenantId, date])
}

enum AttendanceStatus {
  PRESENT
  LATE
  ABSENT
  ON_LEAVE
  HOLIDAY
}

// Penggajian & Kepatuhan Pajak Indonesia
model Payroll {
  id              String            @id @default(cuid())
  tenantId        String
  employeeId      String
  periodMonth     Int               // 1 - 12
  periodYear      Int               // 2026, 2027
  baseSalary      BigInt
  overtimePay     BigInt            @default(0)
  allowances      BigInt            @default(0)
  deductions      BigInt            @default(0)
  bpjsKesehatanCo BigInt            @default(0) // Bagian Perusahaan (4%)
  bpjsKesehatanEmp BigInt           @default(0) // Bagian Karyawan (1%)
  bpjsTkCo        BigInt            @default(0) // JKK, JKM, JHT, JP Perusahaan
  bpjsTkEmp       BigInt            @default(0) // JHT (2%) + JP (1%) Karyawan
  pph21Amount     BigInt            @default(0) // Hasil TER atau Pasal 17
  netSalary       BigInt            // Take Home Pay
  isPublished     Boolean           @default(false)
  paidAt          DateTime?
  slipPdfUrl      String?
  deletedAt       DateTime?
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  tenant          Tenant            @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  employee        Employee          @relation(fields: [employeeId], references: [id], onDelete: Cascade)

  @@unique([tenantId, employeeId, periodMonth, periodYear])
  @@index([tenantId, periodYear, periodMonth])
}

// Klaim / Reimbursement Biaya
model Claim {
  id              String            @id @default(cuid())
  tenantId        String
  employeeId      String
  title           String
  amount          BigInt
  receiptUrl      String
  category        ClaimCategory
  status          ClaimStatus       @default(WAITING_MANAGER_APPROVAL)
  approvedById    String?
  paidInPayrollId String?
  deletedAt       DateTime?
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  tenant          Tenant            @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  employee        Employee          @relation(fields: [employeeId], references: [id], onDelete: Cascade)

  @@index([tenantId, employeeId])
  @@index([tenantId, status])
}

enum ClaimCategory {
  MEDICAL
  TRANSPORT
  MEAL_OVERTIME
  BUSINESS_TRIP
  OFFICE_SUPPLIES
}

enum ClaimStatus {
  WAITING_MANAGER_APPROVAL
  PENDING_FINANCE
  APPROVED
  REJECTED
  PAID
}

// Konfigurasi Shift Kerja
model Shift {
  id              String            @id @default(cuid())
  tenantId        String
  name            String            // "Shift Pagi", "Shift Malam"
  startTime       String            // "09:00"
  endTime         String            // "18:00"
  lateGracePeriod Int               @default(15) // Toleransi menit
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  tenant          Tenant            @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  attendances     Attendance[]

  @@index([tenantId])
}
```

---

## 7. Integrasi Pihak Ketiga & Environment Variables (`docs/env-and-secrets.md`)

### 7.1 Layanan Eksternal (Third-Party Services)
| Layanan | Provider Terpilih | Fungsi Bisnis | Kredensial & Pengelolaan |
|---|---|---|---|
| **Payment Gateway** | Midtrans (Snap & Core API) | Menagih tagihan langganan SaaS tenant via VA, QRIS, Kartu Kredit | Akun Studio StackPlus |
| **Cloud Storage** | Supabase Storage / Cloudflare R2 | Penyimpanan foto selfie absensi, bukti struk reimburse, dan PDF slip gaji | Akun Studio / Project Bucket |
| **Email Transaksional** | Resend | Pengiriman slip gaji, aktivasi akun, dan reminder kontrak PKWT | Akun Domain Resmi StackPlus |
| **Disbursement Payout** | Flip for Business / Bank CSV | Opsi transfer gaji massal langsung dari dashboard | Opsional Tier Enterprise |

### 7.2 Daftar Environment Variables Baru
| Variabel | Sifat | Deskripsi | Contoh Nilai Placeholder |
|---|---|---|---|
| `MIDTRANS_SERVER_KEY` | **Secret** | Server key otentikasi Midtrans | `SB-Mid-server-xxxx...` |
| `MIDTRANS_CLIENT_KEY` | **Publik** | Client key untuk Midtrans Snap SDK | `SB-Mid-client-yyyy...` |
| `MIDTRANS_IS_PRODUCTION` | Konfigurasi | Flag mode production Midtrans | `false` |
| `STORAGE_BUCKET_PRIVATE` | Konfigurasi | Bucket tertutup untuk dokumen KTP & Slip Gaji | `hris-secure-docs` |
| `RESEND_API_KEY` | **Secret** | API Key pengiriman email transaksional | `re_live_998877...` |
| `PAYROLL_ENCRYPTION_KEY` | **Secret** | 32-byte key enkripsi nomor rekening & NIK | `<generate 64-char hex>` |

---

## 8. Standar Non-Fungsional (NFR) & Target Infrastruktur

### 8.1 Standar Kualitas Teknis (NFR)
* **Keamanan Data Pribadi (UU PDP):** Seluruh data sensitif (NIK, Rekening Bank, Slip Gaji) terenkripsi at-rest. Akses file PDF slip gaji dilindungi tanda tangan URL sementara (*Signed URL*, expired 15 menit).
* **Testing Coverage:** Modul perhitungan PPh 21, BPJS, dan upah lembur **WAJIB** mencapai unit test coverage **> 90%** untuk memastikan tidak ada celah salah hitung upah.
* **Performa & Kecepatan:** 
  * Waktu eksekusi kalkulasi payroll massal untuk 100 karyawan selesai dalam < 5 detik.
  * Respon endpoint absensi selfie < 400 ms pada latensi p95.
* **UI/UX Standar V3:** Pengalaman mobile tanpa reload halaman (optimistic update), feedback instan via `react-hot-toast`, status form tervalidasi `class-validator`.

### 8.2 Infrastruktur & Deployment (`docs/deployment.md`)
| Lapisan | Pilihan Utama | Alternatif Cadangan |
|---|---|---|
| **Frontend Web Client** | Vercel (Next.js 16 App Router) | Cloudflare Workers / OpenNext |
| **Backend API Gateway** | Railway (NestJS 11 Container) | Fly.io / Render Web Service |
| **Database PostgreSQL** | Neon PostgreSQL (Pooled Port 6543) | Supabase Managed Database |
| **File Storage CDN** | Cloudflare R2 / Supabase Storage | AWS S3 Jakarta Region (`ap-southeast-3`) |

---

## 9. Rencana Rilis & Milestone

| Milestone | Deliverable Komersial | Estimasi | Check Validasi |
|---|---|---|---|
| **M1: SaaS Multi-Tenant & Billing** | Pendaftaran mandiri tenant, skema database v2, integrasi Midtrans Snap | Minggu ke-2 | `pnpm --filter database exec prisma migrate dev --name init-v2` & Uji coba bayar Midtrans Sandbox |
| **M2: Smart Attendance & Shift** | Geofencing GPS, selfie capture webcam, manajemen multi-shift & lembur PP 35 | Minggu ke-5 | Unit test kalkulasi lembur & Uji geofence radius lokal |
| **M3: Indonesian Statutory Payroll** | Engine PPh 21 TER 2024, BPJS Kesehatan & TK, generate slip gaji PDF terenkripsi | Minggu ke-8 | `pnpm test:cov > 90%` pada folder `apps/api/src/payroll` tervalidasi kalkulator DJP |
| **M4: Reimbursement & Lifecycle** | Modul klaim biaya, tracking kontrak PKWT, alur probation & offboarding paklaring | Minggu ke-10 | E2E integration test flow klaim & reminder cron job |
| **M5: ESS Portal & QA Komersial** | Finalisasi antarmuka mobile karyawan, audit keamanan Gitleaks + Trivy, uji beban k6 | Minggu ke-12 | Lolos quality gate CI/CD, k6 p95 < 300ms, UAT Sign-off beta tester |

---

## 10. Kriteria UAT, Serah-Terima, & Garansi

### 10.1 Protokol UAT Calon Klien Beta (`docs/uat-and-acceptance.md`)
* Sesi uji coba dilakukan pada staging environment bersama 3 agensi/studio mitra StackPlus.
* Pengujian berfokus pada:
  1. Kelancaran karyawan absen dari ponsel (GPS + selfie).
  2. Kesesuaian angka PPh 21 TER dan BPJS pada slip gaji dengan perhitungan internal klien.
  3. Kemudahan C-Level menyetujui payroll dalam 1 klik.

### 10.2 Ketentuan Garansi & Dukungan Operasional (`docs/maintenance-and-support.md`)
* **Garansi Bug Teknis:** 60 hari kalender pemeliharaan intensif pasca peluncuran komersial terbuka.
* **Jaminan Kepatuhan Regulasi:** StackPlus Studio memberikan update formula gratis jika pemerintah Indonesia mengeluarkan pembaruan ketentuan PTKP / Tarif Pajak baru.

---

## 11. Log Perubahan & Change Request (CR) (`docs/change-request.md`)

*Seluruh penyesuaian fitur setelah penandatanganan PRD v2.0 dicatat di tabel berikut:*

| No. CR | Tanggal | Fitur yang Diminta | Dampak Estimasi | Status |
|---|---|---|---|:--:|
| **CR-001** | *Pending* | Integrasi WhatsApp Gateway untuk notifikasi slip gaji & approval | Tambah 1 provider API, estimasi +3 hari | Usulan Fase 2.1 |

---

*Dokumen ini merupakan acuan tunggal pengerjaan StackPlus HRIS v2. Seluruh implementasi kode wajib mematuhi batasan arsitektur di atas.*
