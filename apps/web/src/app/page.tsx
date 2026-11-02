import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  MapPin,
  Scale,
  UsersRound,
  WalletCards,
} from "lucide-react";
import MobileMarketingNav from "@/components/mobile-marketing-nav";

export default function HomePage() {
  return (
    <div className="hris-marketing min-h-screen bg-brand-background text-brand-ink-dark font-sans antialiased selection:bg-brand-primary selection:text-white">
      {/* NAVBAR */}
      <header className="sticky top-6 z-30 max-w-6xl mx-auto px-4">
        <nav className="bg-brand-surface border border-brand-line px-6 py-3.5 rounded-full shadow-sm flex justify-between items-center">
          <Link
            aria-label="StackPlus HRIS Beranda"
            className="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
            href="/"
          >
            <Image
              alt="StackPlus Studio"
              height={32}
              priority
              src="/logo.png"
              className="h-8 w-auto object-contain"
              width={64}
            />
            <span className="font-semibold text-sm text-brand-primary">
              HRIS
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8 font-medium text-sm text-brand-ink">
            <a
              href="#features"
              className="hover:text-brand-primary transition-colors duration-150 ease-standard rounded-md focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
            >
              Fitur
            </a>
            <a
              href="#pricing"
              className="hover:text-brand-primary transition-colors duration-150 ease-standard rounded-md focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
            >
              Harga
            </a>
            <a
              href="#about"
              className="hover:text-brand-primary transition-colors duration-150 ease-standard rounded-md focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
            >
              Tentang Kami
            </a>
          </div>

          <MobileMarketingNav />

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-brand-ink hover:text-brand-primary font-medium text-sm transition-colors duration-150 ease-standard rounded-md focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-primary hover:bg-brand-primary-dark text-white font-medium rounded-full text-sm transition-colors duration-150 ease-standard shadow-xs focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
            >
              <span>Coba Gratis</span>
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </nav>
      </header>

      {/* HERO SECTION */}
      <section className="pt-24 pb-20 px-6 max-w-5xl mx-auto text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-brand-surface border border-brand-line rounded-full text-xs font-medium text-brand-primary shadow-xs">
          <span className="w-2 h-2 rounded-full bg-brand-primary motion-safe:animate-pulse" aria-hidden="true" />
          StackPlus HRIS SaaS Platform v1.0
        </div>

        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-brand-ink-dark leading-[1.15]">
          Sistem HR Modern untuk Tim Bertumbuh
        </h1>

        <p className="max-w-2xl mx-auto text-base md:text-lg text-brand-ink-muted leading-relaxed">
          Kelola absensi GPS, cuti, penggajian, dan kepatuhan pajak dalam satu ruang kerja.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
          <Link
            href="/register"
            className="w-full sm:w-auto px-7 py-3.5 bg-brand-primary hover:bg-brand-primary-dark text-white font-medium rounded-xl text-sm transition-colors duration-150 ease-standard shadow-xs focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
          >
            Mulai uji coba gratis 14 hari
          </Link>
          <Link
            href="/login"
            className="w-full sm:w-auto px-7 py-3.5 bg-brand-surface hover:bg-brand-surface-alt text-brand-ink font-medium rounded-xl text-sm border border-brand-line transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
          >
            Masuk ke Portal
          </Link>
        </div>
      </section>

      {/* FEATURE GRID SECTION */}
      <section id="features" className="py-20 px-6 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-brand-ink-dark">
            Semua Kebutuhan HR dalam Satu Layar
          </h2>
          <p className="text-sm md:text-base text-brand-ink-muted">
            Tinggalkan spreadsheet manual yang rawan kekeliruan dengan otomasi terstruktur.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="bg-brand-surface p-7 rounded-2xl border border-brand-line shadow-xs space-y-4 hover:border-brand-line-strong transition-colors duration-150 ease-standard">
            <div className="w-11 h-11 bg-brand-primary-soft text-brand-primary rounded-xl flex items-center justify-center">
              <MapPin aria-hidden="true" size={22} strokeWidth={1.8} />
            </div>
            <h3 className="text-lg font-semibold text-brand-ink-dark">Presensi Real-time & GPS</h3>
            <p className="text-brand-ink-muted text-sm leading-relaxed">
              Check-in dan check-out mandiri dari ponsel dengan validasi titik
              koordinat GPS dan deteksi otomatis keterlambatan jam kerja.
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-brand-surface p-7 rounded-2xl border border-brand-line shadow-xs space-y-4 hover:border-brand-line-strong transition-colors duration-150 ease-standard">
            <div className="w-11 h-11 bg-success-soft text-success rounded-xl flex items-center justify-center">
              <CalendarDays aria-hidden="true" size={22} strokeWidth={1.8} />
            </div>
            <h3 className="text-lg font-semibold text-brand-ink-dark">Manajemen Cuti & Izin</h3>
            <p className="text-brand-ink-muted text-sm leading-relaxed">
              Karyawan dapat mengajukan izin dan memantau sisa kuota cuti
              tahunan, dengan alur persetujuan instan satu klik bagi tim HRD.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-brand-surface p-7 rounded-2xl border border-brand-line shadow-xs space-y-4 hover:border-brand-line-strong transition-colors duration-150 ease-standard">
            <div className="w-11 h-11 bg-warning-soft text-warning rounded-xl flex items-center justify-center">
              <WalletCards aria-hidden="true" size={22} strokeWidth={1.8} />
            </div>
            <h3 className="text-lg font-semibold text-brand-ink-dark">Penggajian & Slip Gaji Otomatis</h3>
            <p className="text-brand-ink-muted text-sm leading-relaxed">
              Kalkulasi gaji pokok, tunjangan, dan potongan dengan satu
              sentuhan. Cetak slip gaji digital instan kapan saja.
            </p>
          </div>

          {/* Card 4 */}
          <div className="bg-brand-surface p-7 rounded-2xl border border-brand-line shadow-xs space-y-4 hover:border-brand-line-strong transition-colors duration-150 ease-standard">
            <div className="w-11 h-11 bg-brand-surface-alt text-brand-ink rounded-xl flex items-center justify-center">
              <UsersRound aria-hidden="true" size={22} strokeWidth={1.8} />
            </div>
            <h3 className="text-lg font-semibold text-brand-ink-dark">Direktori & Manajemen Tim</h3>
            <p className="text-brand-ink-muted text-sm leading-relaxed">
              Kelola data karyawan terpusat dengan filter jabatan, status
              kontrak, departemen, dan import massal via CSV atau Excel.
            </p>
          </div>

          {/* Card 5 */}
          <div className="bg-brand-surface p-7 rounded-2xl border border-brand-line shadow-xs space-y-4 hover:border-brand-line-strong transition-colors duration-150 ease-standard">
            <div className="w-11 h-11 bg-brand-primary-soft text-brand-primary rounded-xl flex items-center justify-center">
              <ChartNoAxesCombined aria-hidden="true" size={22} strokeWidth={1.8} />
            </div>
            <h3 className="text-lg font-semibold text-brand-ink-dark">Goal & KPI Tracking</h3>
            <p className="text-brand-ink-muted text-sm leading-relaxed">
              Pantau target objektif karyawan per kuartal. Berikan evaluasi
              terukur untuk apresiasi performa tim secara objektif.
            </p>
          </div>

          {/* Card 6 */}
          <div className="bg-brand-surface p-7 rounded-2xl border border-brand-line shadow-xs space-y-4 hover:border-brand-line-strong transition-colors duration-150 ease-standard">
            <div className="w-11 h-11 bg-info-soft text-info rounded-xl flex items-center justify-center">
              <Scale aria-hidden="true" size={22} strokeWidth={1.8} />
            </div>
            <h3 className="text-lg font-semibold text-brand-ink-dark">Kepatuhan Pajak & Log Audit</h3>
            <p className="text-brand-ink-muted text-sm leading-relaxed">
              Kalkulasi estimasi PPh 21, BPJS Ketenagakerjaan & Kesehatan, serta
              jejak audit komprehensif untuk transparansi operasional.
            </p>
          </div>
        </div>
      </section>

      {/* PRICING SECTION */}
      <section id="pricing" className="py-20 px-6 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-brand-ink-dark">
            Investasi Terbaik untuk Efisiensi Bisnis
          </h2>
          <p className="text-sm md:text-base text-brand-ink-muted">
            Pilih paket langganan yang fleksibel mengikuti skala pertumbuhan tim Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Starter */}
          <div className="bg-brand-surface p-7 rounded-2xl border border-brand-line flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-4">
              <span className="text-xs font-semibold text-brand-ink-muted">
                Starter
              </span>
              <p className="text-3xl font-bold text-brand-ink-dark">
                Rp 199.000
                <span className="text-sm font-normal text-brand-ink-muted">/bulan</span>
              </p>
              <p className="text-sm text-brand-ink-muted leading-relaxed">
                Ideal untuk studio atau tim perintis dengan 1 sampai 10 anggota tim.
              </p>

              <ul className="space-y-2.5 text-sm text-brand-ink pt-4 border-t border-brand-line">
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Direktori Karyawan</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Presensi Online & GPS</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Pengajuan Cuti & Saldo</span>
                </li>
              </ul>
            </div>

            <Link
              href="/register"
              className="w-full py-3 bg-brand-surface-alt hover:bg-brand-line text-brand-ink-dark font-medium rounded-xl text-center text-sm transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
            >
              Pilih Paket Starter
            </Link>
          </div>

          {/* Growth */}
          <div className="bg-brand-surface p-7 rounded-2xl border-2 border-brand-primary relative shadow-md flex flex-col justify-between space-y-6">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-primary text-white text-xs font-medium px-3.5 py-0.5 rounded-full shadow-xs">
              Paling Populer
            </span>

            <div className="space-y-4">
              <span className="text-xs font-semibold text-brand-primary">
                Growth
              </span>
              <p className="text-3xl font-bold text-brand-ink-dark">
                Rp 25.000
                <span className="text-sm font-normal text-brand-ink-muted">
                  /karyawan/bulan
                </span>
              </p>
              <p className="text-sm text-brand-ink-muted leading-relaxed">
                Untuk tim yang berkembang pesat (11 sampai 50 karyawan).
              </p>

              <ul className="space-y-2.5 text-sm text-brand-ink pt-4 border-t border-brand-line">
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Semua Fitur Starter</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Penggajian Otomatis (Payroll)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Slip Gaji Elektronik & Cetak PDF</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Ekspor Rekap Data CSV</span>
                </li>
              </ul>
            </div>

            <Link
              href="/register"
              className="w-full py-3 bg-brand-primary hover:bg-brand-primary-dark text-white font-medium rounded-xl text-center text-sm transition-colors duration-150 ease-standard shadow-xs focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
            >
              Mulai Uji Coba 14 Hari
            </Link>
          </div>

          {/* Business */}
          <div className="bg-brand-surface p-7 rounded-2xl border border-brand-line flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-4">
              <span className="text-xs font-semibold text-brand-ink-muted">
                Business
              </span>
              <p className="text-3xl font-bold text-brand-ink-dark">
                Rp 35.000
                <span className="text-sm font-normal text-brand-ink-muted">
                  /karyawan/bulan
                </span>
              </p>
              <p className="text-sm text-brand-ink-muted leading-relaxed">
                Solusi komprehensif untuk perusahaan 51 sampai 100+ karyawan.
              </p>

              <ul className="space-y-2.5 text-sm text-brand-ink pt-4 border-t border-brand-line">
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Semua Fitur Growth</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Kepatuhan Pajak PPh 21 & BPJS</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Manajemen KPI & Evaluasi Kinerja</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Pipeline Rekrutmen (ATS)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                  <span>Log Audit Aktivitas Kepatuhan</span>
                </li>
              </ul>
            </div>

            <Link
              href="/register"
              className="w-full py-3 bg-brand-surface-alt hover:bg-brand-line text-brand-ink-dark font-medium rounded-xl text-center text-sm transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
            >
              Mulai Paket Business
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer
        id="about"
        className="py-12 border-t border-brand-line text-center text-sm text-brand-ink-muted"
      >
        <p>© 2026 StackPlus Studio. Hak cipta dilindungi undang-undang.</p>
        <p className="mt-1 text-xs text-brand-ink-muted">
          Arsitektur SaaS HRIS: Next.js 16 & NestJS Monorepo
        </p>
      </footer>
    </div>
  );
}
