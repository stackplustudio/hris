"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import axios from "axios";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { CircleCheck, Eye, EyeOff } from "lucide-react";

export default function ForgotPasswordPage() {
  const [form, setForm] = useState({
    email: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<"form" | "success">("form");
  const [visiblePasswords, setVisiblePasswords] = useState({
    newPassword: false,
    confirmPassword: false,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();

    if (form.newPassword !== form.confirmPassword) {
      toast.error("Password dan konfirmasi password tidak cocok.");
      return;
    }

    if (form.newPassword.length < 8) {
      toast.error("Password minimal 8 karakter.");
      return;
    }

    setIsLoading(true);

    try {
      await api.patch("/auth/reset-password", {
        email: form.email,
        newPassword: form.newPassword,
      });

      toast.success("Password berhasil diperbarui.");
      setStep("success");
    } catch (error: unknown) {
      let message = "Gagal memperbarui password. Silakan coba lagi.";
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

        <div className="relative z-10 space-y-6 max-w-lg">
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            Reset Password Akun Anda
          </h1>
          <p className="text-white/85 text-base leading-relaxed">
            Masukkan email terdaftar dan kata sandi baru. Fitur ini tersedia untuk
            semua pengguna terdaftar di StackPlus HRIS.
          </p>
          <div className="p-4 bg-white/10 border border-white/20 rounded-xl">
            <p className="text-sm text-white/90">
              <span className="font-semibold">Catatan:</span> Jika Anda lupa email yang terdaftar,
              silakan hubungi Admin HR perusahaan atau tim support StackPlus.
            </p>
          </div>
        </div>

        <div className="relative z-10 text-xs text-white/70">
          © 2026 StackPlus Studio. Hak cipta dilindungi undang-undang.
        </div>
      </div>

      {/* SISI KANAN: Form Reset Password */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 bg-brand-background">
        <div className="w-full max-w-md bg-brand-surface p-8 sm:p-10 rounded-2xl border border-brand-line shadow-xs space-y-7">
          {step === "form" ? (
            <>
              <div className="space-y-1.5">
                <h2 className="text-2xl font-bold text-brand-ink-dark tracking-tight">
                  Reset Password
                </h2>
                <p className="text-brand-ink-muted text-sm">
                  Masukkan email terdaftar dan password baru Anda.
                </p>
              </div>

              <form onSubmit={handleReset} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-email"
                    className="text-xs font-medium text-brand-ink"
                  >
                    Email terdaftar
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="email@perusahaan.com"
                    value={form.email}
                    onChange={handleChange}
                    required
                    className="w-full bg-brand-surface border border-brand-line-strong text-brand-ink-dark px-3.5 py-2.5 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-password"
                    className="text-xs font-medium text-brand-ink"
                  >
                    Password baru
                  </label>
                  <div className="password-field">
                    <input
                      id="reset-password"
                      type={visiblePasswords.newPassword ? "text" : "password"}
                      name="newPassword"
                      autoComplete="new-password"
                      placeholder="Minimal 8 karakter"
                      value={form.newPassword}
                      onChange={handleChange}
                      required
                      minLength={8}
                      className="w-full bg-brand-surface border border-brand-line-strong text-brand-ink-dark px-3.5 py-2.5 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                    />
                    <button
                      aria-label={
                        visiblePasswords.newPassword
                          ? "Sembunyikan password"
                          : "Tampilkan password"
                      }
                      aria-pressed={visiblePasswords.newPassword}
                      className="password-toggle focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
                      onClick={() =>
                        setVisiblePasswords((current) => ({
                          ...current,
                          newPassword: !current.newPassword,
                        }))
                      }
                      type="button"
                    >
                      {visiblePasswords.newPassword ? (
                        <EyeOff aria-hidden="true" size={18} />
                      ) : (
                        <Eye aria-hidden="true" size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-password-confirm"
                    className="text-xs font-medium text-brand-ink"
                  >
                    Konfirmasi password baru
                  </label>
                  <div className="password-field">
                    <input
                      id="reset-password-confirm"
                      type={
                        visiblePasswords.confirmPassword ? "text" : "password"
                      }
                      name="confirmPassword"
                      autoComplete="new-password"
                      placeholder="Ulangi password baru"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      required
                      aria-invalid={
                        Boolean(form.confirmPassword) &&
                        form.newPassword !== form.confirmPassword
                      }
                      aria-describedby={
                        form.confirmPassword &&
                        form.newPassword !== form.confirmPassword
                          ? "reset-password-error"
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
                    form.newPassword !== form.confirmPassword && (
                      <p
                        aria-live="polite"
                        className="text-xs text-danger font-medium"
                        id="reset-password-error"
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
                  {isLoading ? "Memproses…" : "Perbarui password"}
                </button>
              </form>

              <p className="text-center text-sm text-brand-ink-muted">
                Ingat password Anda?{" "}
                <Link
                  href="/login"
                  className="text-brand-primary font-medium hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
                >
                  Kembali ke login
                </Link>
              </p>
            </>
          ) : (
            /* Success State */
            <div className="text-center space-y-5 py-4">
              <CircleCheck
                aria-hidden="true"
                className="mx-auto text-success"
                size={44}
              />
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-brand-ink-dark">
                  Password Diperbarui
                </h2>
                <p className="text-brand-ink-muted text-sm">
                  Password Anda berhasil diperbarui. Silakan login kembali dengan
                  password baru.
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex items-center justify-center bg-brand-primary hover:bg-brand-primary-dark text-white py-2.5 px-6 rounded-lg font-medium text-sm transition-colors duration-150 ease-standard shadow-xs focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
              >
                Masuk sekarang
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
