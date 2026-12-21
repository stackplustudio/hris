"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthFrame } from "@/components/auth/auth-frame";
import { FormFailure } from "@/components/auth/form-failure";
import { PasswordField } from "@/components/auth/password-field";
import { getErrorMessage } from "@/lib/error-messages";
import toast from "react-hot-toast";

type RegisterForm = {
  companyName: string;
  subdomain: string;
  adminEmail: string;
  adminPassword: string;
  confirmPassword: string;
};

export default function RegisterPage() {
  const [form, setForm] = useState<RegisterForm>({
    companyName: "",
    subdomain: "",
    adminEmail: "",
    adminPassword: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const router = useRouter();
  const passwordMismatch = Boolean(form.confirmPassword) && form.adminPassword !== form.confirmPassword;

  const generateSubdomain = (name: string) => name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 30);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFailure(null);
    setForm(current => ({
      ...current,
      [name]: value,
      ...(name === "companyName" ? { subdomain: generateSubdomain(value) } : {}),
    }));
  };

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.adminPassword !== form.confirmPassword) {
      setFailure("Password dan konfirmasi password tidak cocok.");
      return;
    }
    if (form.adminPassword.length < 8) {
      setFailure("Password harus terdiri dari minimal 8 karakter.");
      return;
    }
    if (!form.subdomain) {
      setFailure("Isi nama perusahaan agar subdomain dapat dibuat.");
      return;
    }

    setIsLoading(true);
    setFailure(null);
    try {
      const response = await api.post<{ message?: string }>("/auth/register", {
        companyName: form.companyName,
        subdomain: form.subdomain,
        adminEmail: form.adminEmail,
        adminPassword: form.adminPassword,
      });
      toast.success(response.data.message || "Akun perusahaan berhasil dibuat.");
      router.push("/login");
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      setFailure(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthFrame
      title="Buat akun perusahaan"
      description="Daftarkan perusahaan dan akun administrator untuk mulai menggunakan StackPlus HRIS."
      asideTitle="Ruang kerja HR untuk perusahaan Anda."
      asideDescription="Mulai dengan profil perusahaan dan akun admin. Masa uji coba berlangsung selama 14 hari."
    >
      <form onSubmit={event => { void handleRegister(event); }} className="space-y-5" aria-describedby={failure ? "register-error" : undefined}>
        <fieldset disabled={isLoading} className="min-w-0 space-y-5">
          <div className="space-y-2">
            <label htmlFor="register-company" className="text-sm font-medium">Nama perusahaan</label>
            <Input
              id="register-company"
              type="text"
              name="companyName"
              autoComplete="organization"
              required
              maxLength={120}
              value={form.companyName}
              onChange={handleChange}
              className="h-11"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="register-subdomain" className="text-sm font-medium">Subdomain perusahaan</label>
            <div className="flex min-w-0 items-center gap-2">
              <Input
                id="register-subdomain"
                type="text"
                name="subdomain"
                autoComplete="off"
                required
                maxLength={30}
                pattern="[a-z0-9-]+"
                title="Gunakan huruf kecil, angka, atau tanda hubung."
                value={form.subdomain}
                onChange={handleChange}
                className="h-11 min-w-0"
              />
              <span className="shrink-0 text-sm text-brand-ink-muted">.stackplus.id</span>
            </div>
            <p className="text-xs text-brand-ink-muted">Gunakan huruf kecil, angka, dan tanda hubung.</p>
          </div>

          <div className="space-y-2">
            <label htmlFor="register-email" className="text-sm font-medium">Email administrator</label>
            <Input
              id="register-email"
              type="email"
              name="adminEmail"
              autoComplete="email"
              required
              maxLength={254}
              value={form.adminEmail}
              onChange={handleChange}
              className="h-11"
            />
          </div>

          <PasswordField
            id="register-password"
            label="Password"
            name="adminPassword"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            value={form.adminPassword}
            onChange={handleChange}
            help="Gunakan minimal 8 karakter."
          />
          <PasswordField
            id="register-password-confirm"
            label="Konfirmasi password"
            name="confirmPassword"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            value={form.confirmPassword}
            onChange={handleChange}
            aria-invalid={passwordMismatch || undefined}
            aria-describedby={passwordMismatch ? "register-password-error" : undefined}
          />
          {passwordMismatch && <p id="register-password-error" role="status" className="text-sm text-danger-dark">Password belum cocok.</p>}

          <FormFailure id="register-error" message={failure} />
          <Button type="submit" size="lg" className="w-full" disabled={isLoading} aria-busy={isLoading}>
            {isLoading ? "Membuat akun…" : "Buat akun perusahaan"}
          </Button>
        </fieldset>
      </form>
      <p className="border-t border-brand-line pt-5 text-sm text-brand-ink-muted">
        Sudah punya akun? <Link href="/login" className="auth-link">Masuk</Link>
      </p>
    </AuthFrame>
  );
}
