"use client";

import { useState } from "react";
import { useClientReady } from "@/hooks/useClientReady";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { LoginResponse } from "@cahyodev/database";
import axios from "axios";
import { api } from "@/lib/axios";
import { clearLegacySession, sessionDestination } from "@/lib/session";
import { toast } from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const ready = useClientReady();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await api.post<LoginResponse>("/auth/login", { email, password });
      clearLegacySession();
      toast.success("Berhasil masuk.");
      router.replace(res.data.user.mustChangePassword ? "/change-password" : sessionDestination(res.data.user.role));
      router.refresh();
    } catch (error: unknown) {
      let message = "Email atau password tidak sesuai. Periksa kembali isian Anda.";
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        if (error.response.status !== 401) message = error.response.data.message;
      }
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="hris-auth min-h-screen w-full flex bg-brand-background font-sans overflow-hidden">
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-14 bg-brand-primary text-white relative">
        <div className="relative z-10">
          <Link
            href="/"
            aria-label="StackPlus HRIS Beranda"
            className="inline-block rounded-md focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
          >
            <Image
              src="/logo-white.png"
              alt="StackPlus Studio"
              width={160}
              height={80}
              className="object-contain cursor-pointer"
              priority
            />
          </Link>
        </div>

        <div className="relative z-10 space-y-5 max-w-lg">
          <p className="text-4xl font-bold tracking-tight leading-tight">
            Kelola tim dengan lebih mudah.
          </p>
          <p className="text-white text-base leading-relaxed">
            Satu ruang kerja untuk mengelola karyawan, kehadiran, penggajian,
            dan kebutuhan HR perusahaan Anda.
          </p>
          <div className="pt-2">
            <span className="inline-block bg-white/15 border border-white/25 px-3.5 py-1.5 rounded-full text-xs font-medium">
              StackPlus HRIS
            </span>
          </div>
        </div>

        <div className="relative z-10 text-xs text-white">
          © 2026 StackPlus Studio. Hak cipta dilindungi undang-undang.
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 bg-brand-background relative">
        <div className="w-full max-w-md bg-brand-surface p-8 sm:p-10 rounded-2xl border border-brand-line shadow-xs space-y-7">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-brand-ink-dark tracking-tight">
              Masuk ke StackPlus HRIS
            </h1>
            <p className="text-brand-ink-muted text-sm">
              Gunakan email dan password dari admin perusahaan Anda.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <fieldset disabled={!ready || isLoading} className="min-w-0 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="text-xs font-medium text-brand-ink"
              >
                Alamat email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="nama@stackplus.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-brand-surface border border-brand-line-strong text-brand-ink-dark px-3.5 py-2.5 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="login-password"
                  className="text-xs font-medium text-brand-ink"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="inline-flex min-h-11 items-center text-xs font-medium text-brand-primary hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
                >
                  Lupa password?
                </Link>
              </div>
              <div className="password-field">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full bg-brand-surface border border-brand-line-strong text-brand-ink-dark px-3.5 py-2.5 rounded-lg text-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 transition-colors duration-150 ease-standard"
                />
                <button
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  aria-pressed={showPassword}
                  className="password-toggle focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98]"
                  onClick={() => setShowPassword((isVisible) => !isVisible)}
                  type="button"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" size={18} />
                  ) : (
                    <Eye aria-hidden="true" size={18} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              aria-busy={isLoading}
              disabled={isLoading}
              className="w-full bg-brand-primary hover:bg-brand-primary-dark text-white py-2.5 rounded-lg font-medium text-sm transition-colors duration-150 ease-standard shadow-xs focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading ? "Memproses…" : "Masuk"}
            </button>
          </fieldset>
          </form>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-brand-line"></div>
            <span className="flex-shrink mx-3 text-brand-ink-muted text-xs font-normal">
              Atau
            </span>
            <div className="flex-grow border-t border-brand-line"></div>
          </div>

          <div className="space-y-2.5 text-center">
            <p className="text-sm text-brand-ink">
              Perusahaan baru?{" "}
              <Link
                href="/register"
                className="text-brand-primary font-medium hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-brand-primary focus-visible:outline-offset-2"
              >
                Daftar Akun Perusahaan
              </Link>
            </p>
            <p className="text-xs text-brand-ink-muted">
              Karyawan belum punya akun? Hubungi Admin HRD perusahaan Anda.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
