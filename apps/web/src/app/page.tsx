import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  Clock3,
  FileCheck2,
  MapPin,
  Scale,
  ShieldCheck,
  Sparkles,
  UsersRound,
  WalletCards,
} from "lucide-react";
import MobileMarketingNav from "@/components/mobile-marketing-nav";

function FourPointStar({ className = "size-4 text-brand-primary" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2L12 0Z" />
    </svg>
  );
}

const modules = [
  {
    num: "01",
    title: "Absensi & Validasi GPS",
    desc: "Check-in mandiri dari ponsel dengan titik koordinat GPS dan deteksi otomatis keterlambatan.",
    icon: MapPin,
  },
  {
    num: "02",
    title: "Manajemen Cuti & Izin",
    desc: "Pantau sisa kuota cuti tahunan dan jalankan alur persetujuan satu klik untuk HRD & manajer.",
    icon: CalendarDays,
  },
  {
    num: "03",
    title: "Penggajian & Slip Gaji PDF",
    desc: "Kalkulasi gaji pokok, tunjangan, lembur, dan potongan otomatis dengan slip gaji instan.",
    icon: WalletCards,
  },
  {
    num: "04",
    title: "KPI, PPh 21 & Log Audit",
    desc: "Evaluasi target kuartalan, estimasi PPh 21 & BPJS, serta jejak audit kepatuhan.",
    icon: Scale,
  },
];

const roles = [
  {
    title: "HR Admin & Finance",
    subtitle: "Otomasi & Kepatuhan",
    desc: "Kelola direktori karyawan, proses payroll bulanan, hitung estimasi PPh 21 & BPJS, dan unduh laporan audit tanpa spreadsheet.",
    icon: ShieldCheck,
  },
  {
    title: "Manajer & Lead Tim",
    subtitle: "Persetujuan & KPI",
    desc: "Setujui pengajuan cuti tim secara cepat, pantau ketepatan kehadiran harian, dan evaluasi pencapaian target kuartalan.",
    icon: ChartNoAxesCombined,
  },
  {
    title: "Karyawan (Self-Service)",
    subtitle: "Portal Mandiri",
    desc: "Lakukan absensi GPS dari ponsel, ajukan izin/cuti kapan saja, dan unduh slip gaji elektronik langsung dari portal.",
    icon: UsersRound,
  },
];

const marqueeItems = [
  "Absensi GPS",
  "Cuti & Izin",
  "Payroll Otomatis",
  "Slip Gaji PDF",
  "PPh 21 & BPJS",
  "Evaluasi KPI",
  "Log Audit",
];

export default function HomePage() {
  return (
    <div className="hris-marketing min-h-screen bg-brand-dark-canvas text-brand-background font-sans antialiased selection:bg-brand-primary selection:text-white">
      {/* LIGHT HERO SHEET (Rounded bottom over dark canvas) */}
      <div className="bg-brand-surface text-brand-ink-dark rounded-b-[32px] md:rounded-b-[48px] pb-12 md:pb-16 shadow-lg">
        {/* FLOATING PILL NAVBAR */}
        <header className="sticky top-4 z-30 max-w-6xl mx-auto px-4 pt-4">
          <nav
            aria-label="Navigasi utama"
            className="bg-brand-ink-dark text-brand-background border border-brand-dark-line px-4 sm:px-6 py-2.5 rounded-full shadow-md flex items-center justify-between gap-4"
          >
            {/* Left links */}
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-brand-dark-muted">
              <a
                href="#modules"
                className="hover:text-white transition-colors duration-150 ease-standard rounded-md focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
              >
                Modul
              </a>
              <a
                href="#roles"
                className="hover:text-white transition-colors duration-150 ease-standard rounded-md focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
              >
                Peran Tim
              </a>
            </div>

            {/* Center Brand */}
            <Link
              aria-label="StackPlus HRIS Beranda"
              className="flex items-center gap-2 rounded-full px-2 py-1 focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
              href="/"
            >
              <Image
                alt="StackPlus Studio"
                height={28}
                priority
                src="/logo-white.png"
                className="h-7 w-auto object-contain"
                width={56}
              />
              <span className="inline-flex items-center rounded-full bg-brand-primary px-2.5 py-0.5 text-xs font-semibold text-white">
                HRIS
              </span>
            </Link>

            {/* Right links & CTA */}
            <div className="hidden md:flex items-center gap-5">
              <a
                href="#pricing"
                className="text-sm font-medium text-brand-dark-muted hover:text-white transition-colors duration-150 ease-standard rounded-md focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
              >
                Harga
              </a>
              <Link
                href="/login"
                className="text-sm font-medium text-brand-dark-muted hover:text-white transition-colors duration-150 ease-standard rounded-md focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-brand-primary hover:bg-brand-primary-dark text-white font-semibold rounded-full text-sm transition-colors duration-150 ease-standard focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 active:scale-[0.98]"
              >
                <span>Coba Gratis</span>
                <ArrowRight aria-hidden="true" size={15} />
              </Link>
            </div>

            <MobileMarketingNav />
          </nav>
        </header>

        {/* HERO EDITORIAL SECTION */}
        <section className="max-w-6xl mx-auto px-6 pt-12 md:pt-16">
          <div className="relative text-center max-w-4xl mx-auto space-y-5">
            <div className="hidden sm:block absolute -left-8 top-2">
              <FourPointStar className="size-7 text-brand-primary/80" />
            </div>
            <div className="hidden sm:block absolute -right-6 bottom-4">
              <FourPointStar className="size-5 text-brand-primary" />
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-brand-line bg-brand-background px-4 py-1.5 text-xs font-semibold text-brand-ink">
              <Sparkles aria-hidden="true" size={14} className="text-brand-primary" />
              Platform HRIS Terpadu untuk Tim Modern Indonesia
            </span>

            <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-brand-ink-dark leading-[1.08]">
              Absensi, Cuti, dan Gaji Tim Anda,{" "}
              <span className="inline-block bg-brand-primary text-white px-4 py-0.5 rounded-full">
                Rapi
              </span>{" "}
              di Satu Tempat.
            </h1>
          </div>

          {/* 3-COLUMN BENTO HERO FOOTER */}
          <div className="mt-10 md:mt-14 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            {/* Left Copy & Outline Pill */}
            <div className="lg:col-span-4 space-y-5 text-left order-2 lg:order-1">
              <p className="text-sm md:text-base text-brand-ink-muted leading-relaxed">
                StackPlus HRIS menggantikan spreadsheet, grup chat, dan formulir kertas dengan alur kerja terstruktur untuk HR, manajer, dan karyawan.
              </p>
              <a
                href="#modules"
                className="inline-flex items-center gap-2 rounded-full border border-brand-line-strong bg-brand-surface px-5 py-2.5 text-sm font-semibold text-brand-ink-dark hover:bg-brand-surface-alt transition-colors duration-150 ease-standard"
              >
                <span>Eksplorasi Modul</span>
                <ArrowUpRight aria-hidden="true" size={16} className="text-brand-primary" />
              </a>
            </div>

            {/* Center Product Preview Card + Overlapping Dual-Pill CTAs */}
            <div className="lg:col-span-5 order-1 lg:order-2">
              <div className="relative rounded-3xl border border-brand-line bg-brand-background p-5 pb-10 shadow-sm">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-brand-line">
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full bg-brand-primary" />
                    <span className="text-xs font-semibold text-brand-ink-dark">
                      Ringkasan Operasional Hari Ini
                    </span>
                  </div>
                  <span className="rounded-full bg-brand-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary-dark">
                    Live Sync
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-brand-surface border border-brand-line p-3.5">
                    <p className="text-[11px] font-medium text-brand-ink-muted">Kehadiran GPS</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-brand-ink-dark">98.4%</p>
                    <p className="mt-0.5 text-[11px] font-medium text-success">Tepat waktu tervalidasi</p>
                  </div>
                  <div className="rounded-2xl bg-brand-surface border border-brand-line p-3.5">
                    <p className="text-[11px] font-medium text-brand-ink-muted">Payroll Bulan Ini</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-brand-primary">Siap</p>
                    <p className="mt-0.5 text-[11px] font-medium text-brand-ink-muted">PPh 21 &amp; BPJS otomatis</p>
                  </div>
                </div>

                {/* Overlapping Dual-Pill CTA */}
                <div className="mt-5 -mb-14 flex flex-col sm:flex-row items-center justify-center gap-2.5 rounded-full bg-brand-ink-dark p-2 shadow-md">
                  <Link
                    href="/register"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-brand-primary hover:bg-brand-primary-dark px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 ease-standard active:scale-[0.98]"
                  >
                    <span>Coba Gratis 14 Hari</span>
                  </Link>
                  <Link
                    href="/login"
                    className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-brand-dark-surface-elevated hover:bg-brand-ink px-5 py-2.5 text-sm font-medium text-brand-background transition-colors duration-150 ease-standard active:scale-[0.98]"
                  >
                    Masuk ke Portal
                  </Link>
                </div>
              </div>
            </div>

            {/* Right KPI Highlight */}
            <div className="lg:col-span-3 flex lg:flex-col items-center lg:items-end justify-between lg:justify-end gap-2 text-left lg:text-right order-3 pt-4 lg:pt-0">
              <div className="flex items-center gap-1 text-brand-primary">
                <FourPointStar className="size-4" />
                <FourPointStar className="size-4" />
                <FourPointStar className="size-4" />
                <FourPointStar className="size-4" />
                <FourPointStar className="size-4" />
              </div>
              <div>
                <p className="font-heading text-3xl font-bold tabular-nums text-brand-ink-dark">
                  14 Hari
                </p>
                <p className="text-xs font-medium text-brand-ink-muted">
                  Uji Coba Penuh Tanpa Kartu
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* DARK BENTO STATS BAR */}
      <section className="max-w-6xl mx-auto px-6 pt-12 md:pt-16">
        <div className="rounded-3xl border border-brand-dark-line bg-brand-dark-surface p-6 md:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-brand-dark-line">
          <div className="lg:px-6 first:lg:pl-2">
            <p className="font-heading text-3xl md:text-4xl font-bold tabular-nums text-white">100%</p>
            <p className="mt-1 text-xs md:text-sm text-brand-dark-muted">Otomasi Perhitungan Gaji</p>
          </div>
          <div className="lg:px-6">
            <p className="font-heading text-3xl md:text-4xl font-bold tabular-nums text-white">GPS</p>
            <p className="mt-1 text-xs md:text-sm text-brand-dark-muted">Validasi Lokasi Presensi</p>
          </div>
          <div className="lg:px-6">
            <p className="font-heading text-3xl md:text-4xl font-bold tabular-nums text-white">PPh 21</p>
            <p className="mt-1 text-xs md:text-sm text-brand-dark-muted">Estimasi Pajak &amp; BPJS</p>
          </div>
          <div className="lg:px-6">
            <p className="font-heading text-3xl md:text-4xl font-bold tabular-nums text-white">&lt; 30 dtk</p>
            <p className="mt-1 text-xs md:text-sm text-brand-dark-muted">Terbit Slip Gaji Digital</p>
          </div>
        </div>
      </section>

      {/* ASYMMETRIC BENTO SHOWCASE ("Turning Ideas Into Masterpieces" pattern) */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-20 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <h2 className="lg:col-span-7 font-heading text-3xl md:text-4xl font-bold tracking-tight text-white leading-tight">
            Mengubah Proses HR Manual Menjadi{" "}
            <span className="text-brand-primary">Alur Kerja Otomatis</span>
          </h2>
          <p className="lg:col-span-5 text-sm md:text-base text-brand-dark-muted leading-relaxed">
            Dari check-in pagi hingga rekap gaji akhir bulan, seluruh data karyawan terhubung secara real-time tanpa input ulang.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Large Left Bento Card */}
          <div className="md:col-span-7 relative rounded-3xl border border-brand-dark-line bg-brand-dark-surface p-6 md:p-8 flex flex-col justify-between min-h-[300px] overflow-hidden">
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-dark-line bg-brand-dark-canvas px-3.5 py-1.5 text-xs font-medium text-brand-dark-muted">
                <Clock3 aria-hidden="true" size={14} className="text-brand-primary" />
                Rekap Absensi &amp; Lembur Real-time
              </span>
              <FourPointStar className="size-6 text-brand-primary" />
            </div>

            <div className="my-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-brand-dark-line bg-brand-dark-canvas p-4">
                <p className="text-xs text-brand-dark-muted">Hadir Tepat Waktu</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-white">142</p>
              </div>
              <div className="rounded-2xl border border-brand-dark-line bg-brand-dark-canvas p-4">
                <p className="text-xs text-brand-dark-muted">Pengajuan Cuti</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-white">4</p>
              </div>
              <div className="rounded-2xl border border-brand-dark-line bg-brand-dark-canvas p-4">
                <p className="text-xs text-brand-dark-muted">Slip Gaji Terbit</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-brand-primary">100%</p>
              </div>
            </div>

            <div className="inline-flex items-center justify-between gap-4 rounded-2xl bg-brand-primary px-5 py-3.5 text-white">
              <span className="text-xs sm:text-sm font-bold tracking-wide uppercase">
                Platform HRIS Terpadu StackPlus
              </span>
              <ArrowUpRight aria-hidden="true" size={18} className="shrink-0" />
            </div>
          </div>

          {/* Right Bento Card */}
          <div className="md:col-span-5 rounded-3xl border border-brand-dark-line bg-brand-dark-surface p-6 md:p-8 flex flex-col justify-between min-h-[300px]">
            <div className="space-y-4">
              <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-brand-primary text-white">
                <FileCheck2 aria-hidden="true" size={22} />
              </div>
              <h3 className="font-heading text-xl font-bold text-white">
                Persetujuan &amp; Audit Transparan
              </h3>
              <p className="text-sm text-brand-dark-muted leading-relaxed">
                Setiap perubahan data gaji, persetujuan cuti, dan akses peran tercatat otomatis di log audit kepatuhan.
              </p>
            </div>

            <div className="pt-6 border-t border-brand-dark-line flex items-center justify-between">
              <span className="text-xs font-medium text-brand-dark-muted">
                Siap untuk tim 10–500+ karyawan
              </span>
              <Link
                href="/register"
                aria-label="Daftar uji coba gratis"
                className="inline-flex size-10 items-center justify-center rounded-full bg-brand-dark-surface-elevated hover:bg-brand-primary text-white transition-colors duration-150 ease-standard"
              >
                <ArrowRight aria-hidden="true" size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* MODULES BENTO CONTAINER ("Our Services" pattern with vertical tab) */}
      <section id="modules" className="max-w-6xl mx-auto px-6 py-8">
        <div className="relative rounded-[32px] border border-brand-dark-line bg-brand-dark-surface p-6 sm:p-10 md:pl-16">
          {/* Vertical Side Tab */}
          <div className="hidden md:flex absolute left-0 top-12 bg-brand-primary text-white text-[11px] font-bold tracking-widest uppercase px-2.5 py-4 rounded-r-xl [writing-mode:vertical-rl] rotate-180">
            MODUL HRIS
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Heading + Numbered Pill List */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <h2 className="font-heading text-3xl md:text-4xl font-bold text-white leading-tight">
                  Semua{" "}
                  <span className="inline-block bg-brand-primary text-white px-4 py-0.5 rounded-full">
                    Kebutuhan HR
                  </span>
                </h2>
                <p className="text-sm text-brand-dark-muted leading-relaxed">
                  Modul lengkap yang dirancang untuk mengurangi pekerjaan administratif berulang.
                </p>
              </div>

              <div className="space-y-3">
                {modules.map((mod) => (
                  <div
                    key={mod.num}
                    className="group flex items-center justify-between gap-4 rounded-full border border-brand-dark-line bg-brand-dark-canvas px-4 py-3 hover:border-brand-primary transition-colors duration-150 ease-standard"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-dark-surface-elevated text-xs font-bold tabular-nums text-white group-hover:bg-brand-primary transition-colors duration-150 ease-standard">
                        {mod.num}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {mod.title}
                        </p>
                        <p className="text-xs text-brand-dark-muted truncate">
                          {mod.desc}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-brand-dark-line text-brand-dark-muted group-hover:bg-brand-primary group-hover:border-brand-primary group-hover:text-white transition-colors duration-150 ease-standard">
                      <ArrowRight aria-hidden="true" size={15} />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: 2-Column Bento Visual + Stacked Action Cards */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-brand-dark-line bg-brand-dark-canvas p-5 flex flex-col justify-between min-h-[260px]">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-brand-primary/20 text-brand-primary-soft px-3 py-1 text-xs font-semibold">
                    Direktori &amp; ATS
                  </span>
                  <UsersRound aria-hidden="true" size={18} className="text-brand-primary" />
                </div>
                <div className="space-y-2 my-4">
                  <p className="font-heading text-lg font-bold text-white">
                    Data Karyawan Terpusat
                  </p>
                  <p className="text-xs text-brand-dark-muted leading-relaxed">
                    Filter berdasarkan jabatan, status kontrak, departemen, serta import massal CSV/Excel dalam hitungan detik.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full border border-brand-dark-line px-2.5 py-1 text-[11px] text-brand-dark-muted">
                    Kontrak
                  </span>
                  <span className="rounded-full border border-brand-dark-line px-2.5 py-1 text-[11px] text-brand-dark-muted">
                    Departemen
                  </span>
                  <span className="rounded-full border border-brand-dark-line px-2.5 py-1 text-[11px] text-brand-dark-muted">
                    Rekrutmen
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <Link
                  href="/login"
                  className="flex-1 rounded-2xl border border-brand-dark-line bg-brand-dark-canvas hover:bg-brand-dark-surface-elevated p-5 flex flex-col justify-between transition-colors duration-150 ease-standard"
                >
                  <p className="text-sm font-medium text-brand-dark-muted">
                    Sudah memiliki akun perusahaan?
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="font-heading text-base font-bold text-white">
                      Masuk ke Portal
                    </span>
                    <span className="inline-flex size-9 items-center justify-center rounded-full bg-brand-dark-surface-elevated text-white">
                      <ArrowUpRight aria-hidden="true" size={16} />
                    </span>
                  </div>
                </Link>

                <Link
                  href="/register"
                  className="flex-1 rounded-2xl bg-brand-primary hover:bg-brand-primary-dark p-5 flex flex-col justify-between text-white transition-colors duration-150 ease-standard"
                >
                  <p className="text-sm font-medium text-white/90">
                    Siap mencoba StackPlus HRIS untuk tim Anda?
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="font-heading text-base font-bold">
                      Mulai Gratis 14 Hari
                    </span>
                    <span className="inline-flex size-9 items-center justify-center rounded-full bg-white text-brand-primary">
                      <ArrowUpRight aria-hidden="true" size={16} />
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TYPOGRAPHIC MARQUEE DIVIDER */}
      <div className="py-12 overflow-hidden">
        <div className="animate-hris-marquee items-center gap-8">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <div key={`${item}-${idx}`} className="flex items-center gap-8 shrink-0">
              <span className="font-heading text-2xl md:text-3xl font-bold tracking-tight text-white">
                {item}
              </span>
              <FourPointStar className="size-5 text-brand-primary shrink-0" />
            </div>
          ))}
        </div>
        <div className="max-w-5xl mx-auto px-6 mt-6 flex items-center gap-4">
          <div className="h-px flex-1 bg-brand-dark-line" />
          <FourPointStar className="size-4 text-brand-dark-muted" />
          <div className="h-px flex-1 bg-brand-dark-line" />
        </div>
      </div>

      {/* LIGHT SECTION: ROLES & PRICING ("Meet the Team" light card grid pattern) */}
      <div className="bg-brand-background text-brand-ink-dark rounded-[32px] md:rounded-[48px] py-16 md:py-20">
        {/* ROLES GRID */}
        <section id="roles" className="max-w-6xl mx-auto px-6 pb-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <h2 className="font-heading text-3xl md:text-4xl font-bold tracking-tight text-brand-ink-dark">
              Dirancang untuk{" "}
              <span className="inline-block bg-brand-primary text-white px-4 py-0.5 rounded-full">
                Setiap Peran
              </span>
            </h2>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 self-start rounded-full border border-brand-line-strong bg-brand-surface px-5 py-2.5 text-sm font-semibold text-brand-ink-dark hover:bg-brand-surface-alt transition-colors duration-150 ease-standard"
            >
              <span>Buat Akun Tim</span>
              <ArrowUpRight aria-hidden="true" size={16} className="text-brand-primary" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {roles.map((role) => (
              <div
                key={role.title}
                className="rounded-2xl border border-brand-line bg-brand-surface p-6 space-y-4 shadow-xs hover:border-brand-line-strong transition-colors duration-150 ease-standard"
              >
                <div className="flex items-center gap-3.5">
                  <div className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-primary-soft text-brand-primary">
                    <role.icon aria-hidden="true" size={22} />
                  </div>
                  <div>
                    <h3 className="font-heading text-base font-bold text-brand-ink-dark">
                      {role.title}
                    </h3>
                    <p className="text-xs font-medium text-brand-primary">
                      {role.subtitle}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-brand-ink-muted leading-relaxed">
                  {role.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* PRICING SECTION */}
        <section id="pricing" className="max-w-6xl mx-auto px-6 pt-4">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <h2 className="font-heading text-3xl md:text-4xl font-bold tracking-tight text-brand-ink-dark">
              Investasi Terbaik untuk{" "}
              <span className="inline-block bg-brand-primary text-white px-4 py-0.5 rounded-full">
                Efisiensi Bisnis
              </span>
            </h2>
            <p className="text-sm md:text-base text-brand-ink-muted">
              Pilih paket langganan yang fleksibel mengikuti skala pertumbuhan tim Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {/* Starter */}
            <div className="bg-brand-surface p-7 rounded-3xl border border-brand-line flex flex-col justify-between space-y-6 shadow-xs">
              <div className="space-y-4">
                <span className="inline-block rounded-full bg-brand-surface-alt px-3 py-1 text-xs font-semibold text-brand-ink-muted">
                  Starter
                </span>
                <p className="text-3xl font-bold tabular-nums text-brand-ink-dark">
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
                    <span>Absensi Online &amp; GPS</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                    <span>Pengajuan Cuti &amp; Saldo</span>
                  </li>
                </ul>
              </div>

              <Link
                href="/register"
                className="w-full py-3 bg-brand-surface-alt hover:bg-brand-line text-brand-ink-dark font-semibold rounded-full text-center text-sm transition-colors duration-150 ease-standard"
              >
                Pilih Paket Starter
              </Link>
            </div>

            {/* Growth */}
            <div className="bg-brand-surface p-7 rounded-3xl border-2 border-brand-primary relative shadow-md flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block rounded-full bg-brand-primary text-white px-3 py-1 text-xs font-semibold">
                    Growth
                  </span>
                  <span className="text-xs font-semibold text-brand-primary-dark">
                    Populer · 11–50 orang
                  </span>
                </div>
                <p className="text-3xl font-bold tabular-nums text-brand-ink-dark">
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
                    <span>Slip Gaji Elektronik &amp; Cetak PDF</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                    <span>Ekspor Rekap Data CSV</span>
                  </li>
                </ul>
              </div>

              <Link
                href="/register"
                className="w-full py-3 bg-brand-primary hover:bg-brand-primary-dark text-white font-semibold rounded-full text-center text-sm transition-colors duration-150 ease-standard shadow-xs"
              >
                Coba Gratis 14 Hari
              </Link>
            </div>

            {/* Business */}
            <div className="bg-brand-surface p-7 rounded-3xl border border-brand-line flex flex-col justify-between space-y-6 shadow-xs">
              <div className="space-y-4">
                <span className="inline-block rounded-full bg-brand-surface-alt px-3 py-1 text-xs font-semibold text-brand-ink-muted">
                  Business
                </span>
                <p className="text-3xl font-bold tabular-nums text-brand-ink-dark">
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
                    <span>Kepatuhan Pajak PPh 21 &amp; BPJS</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check aria-hidden="true" size={16} className="text-success shrink-0" />
                    <span>Manajemen KPI &amp; Evaluasi Kinerja</span>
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
                className="w-full py-3 bg-brand-surface-alt hover:bg-brand-line text-brand-ink-dark font-semibold rounded-full text-center text-sm transition-colors duration-150 ease-standard"
              >
                Mulai Paket Business
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* PRE-FOOTER DARK CTA */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-xl space-y-3">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-white">
              Mulai Rapikan HR Tim Anda Hari Ini
            </h2>
            <p className="text-sm md:text-base text-brand-dark-muted leading-relaxed">
              Aktifkan ruang kerja perusahaan dalam beberapa menit dan rasakan alur absensi, cuti, serta payroll yang terstruktur.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-full bg-brand-primary hover:bg-brand-primary-dark px-6 py-3.5 text-sm font-semibold text-white transition-colors duration-150 ease-standard"
            >
              <span>Daftar Uji Coba Gratis</span>
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-brand-dark-line bg-brand-dark-surface hover:bg-brand-dark-surface-elevated px-6 py-3.5 text-sm font-semibold text-white transition-colors duration-150 ease-standard"
            >
              <span>Masuk ke Portal</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SOLID BRAND-PRIMARY ROUNDED-TOP FOOTER */}
      <footer
        id="about"
        className="bg-brand-primary text-white rounded-t-[32px] md:rounded-t-[48px] pt-12 pb-10 px-6"
      >
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-white/20">
            <div className="flex items-center gap-3">
              <Image
                alt="StackPlus Studio"
                height={32}
                src="/logo-white.png"
                className="h-8 w-auto object-contain"
                width={64}
              />
              <span className="font-heading text-lg font-bold">StackPlus HRIS</span>
            </div>
            <p className="max-w-md text-sm text-white/90 leading-relaxed">
              Platform manajemen SDM terpadu untuk absensi GPS, persetujuan cuti, penggajian otomatis, dan kepatuhan PPh 21.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
            <div className="space-y-3">
              <p className="font-semibold text-white">Produk</p>
              <ul className="space-y-2 text-white/80">
                <li><a href="#modules" className="hover:text-white">Modul HRIS</a></li>
                <li><a href="#roles" className="hover:text-white">Peran Tim</a></li>
                <li><a href="#pricing" className="hover:text-white">Paket Harga</a></li>
              </ul>
            </div>
            <div className="space-y-3">
              <p className="font-semibold text-white">Akses</p>
              <ul className="space-y-2 text-white/80">
                <li><Link href="/login" className="hover:text-white">Masuk Portal</Link></li>
                <li><Link href="/register" className="hover:text-white">Coba Gratis 14 Hari</Link></li>
                <li><Link href="/forgot-password" className="hover:text-white">Pemulihan Akun</Link></li>
              </ul>
            </div>
            <div className="space-y-3">
              <p className="font-semibold text-white">Kepatuhan</p>
              <ul className="space-y-2 text-white/80">
                <li>PPh 21 &amp; BPJS</li>
                <li>Log Audit Aktivitas</li>
                <li>Validasi Presensi GPS</li>
              </ul>
            </div>
            <div className="space-y-3">
              <p className="font-semibold text-white">StackPlus Studio</p>
              <p className="text-xs text-white/80 leading-relaxed">
                Arsitektur SaaS HRIS: Next.js 16 &amp; NestJS Monorepo.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-white/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/80">
            <p>© 2026 StackPlus Studio. Hak cipta dilindungi undang-undang.</p>
            <p>One Studio. One Design Language.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
