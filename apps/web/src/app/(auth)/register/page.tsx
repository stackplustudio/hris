"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import axios from "axios";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { Check, Eye, EyeOff } from "lucide-react";

export default function RegisterPage() {
  const [form, setForm] = useState({
    companyName: "",
    subdomain: "",
    adminEmail: "",
    adminPassword: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState({
    adminPassword: false,
    confirmPassword: false,
  });
  const router = useRouter();

  const generateSubdomain = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 30);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === "companyName") {
        updated.subdomain = generateSubdomain(value);
      }
      return updated;
    });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (form.adminPassword !== form.confirmPassword) {
      toast.error("Password dan konfirmasi password tidak cocok.");
      return;
    }

    if (form.adminPassword.length < 8) {
      toast.error("Password minimal 8 karakter.");
      return;
    }

    if (!form.subdomain) {
      toast.error("Subdomain tidak boleh kosong.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await api.post("/auth/register", {
        companyName: form.companyName,
        subdomain: form.subdomain,
        adminEmail: form.adminEmail,
        adminPassword: form.adminPassword,
      });

      toast.success(res.data.message || "Akun berhasil dibuat.");

      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch (error: unknown) {
      let message = "Gagal membuat akun. Silakan coba lagi.";
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        message = error.response.data.message;
      }
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="hris-auth min-h-screen w-full flex bg-brand-background font-sans overflow-hidden">
      {/* SISI KIRI: Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-14 bg-brand-primary text-white relative">
        <div className="relative z-10">
          <Link
            href="/"
            aria-label="StackPlus HRIS Beranda"
            className="inline-block rounded-md focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
          >
            <Image
              src="/logo.png"
              alt="StackPlus Studio"
              width={160}
              height={80}
              className="object-contain filter brightness-0 invert"
              priority
            />
          </Link>
        </div>

        <div className="relative z-10 space-y-7 max-w-lg">
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            Mulai Perjalanan Digital Anda.
          </h1>
          <p className="text-white/85 text-base leading-relaxed">
            Daftar gratis selama 14 hari. Kelola karyawan, kehadiran, payroll,
            dan performa tim Anda dalam satu platform terintegrasi.
          </p>

          {/* Fitur-fitur unggulan */}
          <ul className="space-y-2.5">
            {[
              "Manajemen Karyawan & Direktori",
              "Absensi GPS Real-time",
              "Payroll & Slip Gaji Otomatis",
              "Manajemen Cuti & Perizinan",
              "Evaluasi Kinerja (KPI)",
            ].map((feature) => (
              <li
                key={feature}
                className="flex items-center gap-2.5 text-white/90 text-sm font-medium"
              >
                <Check aria-hidden="true" size={16} className="text-white shrink-0" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          <div className="pt-1">
            <span className="inline-block bg-white/15 border border-white/25 px-3.5 py-1.5 rounded-full text-xs font-medium">
              Gratis 14 hari, tidak perlu kartu kredit
            </span>
          </div>
        </div>

        <div className="relative z-10 text-xs text-white/70">
          © 2026 StackPlus Studio. Hak cipta dilindungi undang-undang.
        </div>
      </div>

      {/* SISI KANAN: Form Register */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 bg-brand-background overflow-y-auto">
        <div className="w-full max-w-md bg-brand-surface p-8 sm:p-10 rounded-2xl border border-brand-line shadow-xs space-y-6 my-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold text-brand-ink-dark tracking-tight">
              Buat Akun Perusahaan
            </h2>
            <p className="text-brand-ink-muted text-sm">
              Isi data di bawah untuk memulai trial gratis 14 hari.
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            {/* Nama Perusahaan */}
            <div className="space-y-1.5">
              <label
                htmlFor="register-company"
                className="text-xs font-medium text-brand-ink"
              >
                Nama perusahaan
              </label>
              <input
                id="register-company"
                type="text"
                name="companyName"
                autoComplete="organization"
                placeholder="PT Contoh Jaya Indonesia"
                value={form.companyName}
                onChange={handleChange}
                required
                className="w-full bg-brand-surface border border-brand-line-strong text-brand-ink-dark px-3.5 py-2.5 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
              />
            </div>

            {/* Subdomain */}
            <div className="space-y-1.5">
              <label
                htmlFor="register-subdomain"
                className="text-xs font-medium text-brand-ink"
              >
                Subdomain
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="register-subdomain"
                  type="text"
                  name="subdomain"
                  placeholder="contoh-jaya"
                  value={form.subdomain}
                  onChange={handleChange}
                  required
                  pattern="[a-z0-9-]+"
                  title="Hanya huruf kecil, angka, dan strip (-)"
                  className="flex-1 bg-brand-surface border border-brand-line-strong text-brand-ink-dark px-3.5 py-2.5 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                />
                <span className="text-xs text-brand-ink-muted font-medium whitespace-nowrap">
                  .stackplus.id
                </span>
              </div>
              <p className="text-xs text-brand-ink-muted">
                Hanya huruf kecil, angka, dan tanda strip. Identitas unik perusahaan Anda.
              </p>
            </div>

            {/* Email Admin */}
            <div className="space-y-1.5">
              <label
                htmlFor="register-email"
                className="text-xs font-medium text-brand-ink"
              >
                Email admin
              </label>
              <input
                id="register-email"
                type="email"
                name="adminEmail"
                autoComplete="email"
                placeholder="admin@perusahaan.com"
                value={form.adminEmail}
                onChange={handleChange}
                required
                className="w-full bg-brand-surface border border-brand-line-strong text-brand-ink-dark px-3.5 py-2.5 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label
                htmlFor="register-password"
                className="text-xs font-medium text-brand-ink"
              >
                Password
              </label>
              <div className="password-field">
                <input
                  id="register-password"
                  type={visiblePasswords.adminPassword ? "text" : "password"}
                  name="adminPassword"
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  value={form.adminPassword}
                  onChange={handleChange}
                  required
                  minLength={8}
                  className="w-full bg-brand-surface border border-brand-line-strong text-brand-ink-dark px-3.5 py-2.5 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                />
                <button
                  aria-label={
                    visiblePasswords.adminPassword
                      ? "Sembunyikan password"
                      : "Tampilkan password"
                  }
                  aria-pressed={visiblePasswords.adminPassword}
                  className="password-toggle focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
                  onClick={() =>
                    setVisiblePasswords((current) => ({
                      ...current,
                      adminPassword: !current.adminPassword,
                    }))
                  }
                  type="button"
                >
                  {visiblePasswords.adminPassword ? (
                    <EyeOff aria-hidden="true" size={18} />
                  ) : (
                    <Eye aria-hidden="true" size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* Konfirmasi Password */}
            <div className="space-y-1.5">
              <label
                htmlFor="register-password-confirm"
                className="text-xs font-medium text-brand-ink"
              >
                Konfirmasi password
              </label>
              <div className="password-field">
                <input
                  id="register-password-confirm"
                  type={visiblePasswords.confirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  autoComplete="new-password"
                  placeholder="Ulangi password di atas"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                  aria-invalid={
                    Boolean(form.confirmPassword) &&
                    form.adminPassword !== form.confirmPassword
                  }
                  aria-describedby={
                    form.confirmPassword &&
                    form.adminPassword !== form.confirmPassword
                      ? "register-password-error"
                      : undefined
                  }
                  className="w-full bg-brand-surface border border-brand-line-strong text-brand-ink-dark px-3.5 py-2.5 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                />
                <button
                  aria-label={
                    visiblePasswords.confirmPassword
                      ? "Sembunyikan password"
                      : "Tampilkan password"
                  }
                  aria-pressed={visiblePasswords.confirmPassword}
                  className="password-toggle focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
                  onClick={() =>
                    setVisiblePasswords((current) => ({
                      ...current,
                      confirmPassword: !current.confirmPassword,
                    }))
                  }
                  type="button"
                >
                  {visiblePasswords.confirmPassword ? (
                    <EyeOff aria-hidden="true" size={18} />
                  ) : (
                    <Eye aria-hidden="true" size={18} />
                  )}
                </button>
              </div>
              {form.confirmPassword &&
                form.adminPassword !== form.confirmPassword && (
                  <p
                    aria-live="polite"
                    className="text-xs text-danger font-medium"
                    id="register-password-error"
                  >
                    Password tidak cocok
                  </p>
                )}
            </div>

            <button
              type="submit"
              aria-busy={isLoading}
              disabled={isLoading}
              className="w-full bg-brand-primary hover:bg-brand-primary-dark text-white py-2.5 rounded-lg font-medium text-sm transition-colors duration-150 ease-standard shadow-xs focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading ? "Memproses…" : "Daftar sekarang"}
            </button>
          </form>

          <p className="text-center text-sm text-brand-ink-muted">
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="text-brand-primary font-medium hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
            >
              Masuk di sini
            </Link>
          </p>

          <p className="text-center text-xs text-brand-ink-muted">
            Dengan mendaftar, Anda menyetujui{" "}
            <span className="font-medium text-brand-ink">
              Syarat dan Ketentuan
            </span>{" "}
            serta{" "}
            <span className="font-medium text-brand-ink">
              Kebijakan Privasi
            </span>{" "}
            StackPlus Studio.
          </p>
        </div>
      </div>
    </main>
  );
}
