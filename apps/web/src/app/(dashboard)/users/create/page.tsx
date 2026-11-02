'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { toast } from 'react-hot-toast';

export default function CreateUserPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'USER',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post('/users', formData);
      toast.success('Berhasil menambahkan user baru');
      router.push('/dashboard/users');
    } catch (error: any) {
      toast.error('Gagal: ' + (error.response?.data?.message || 'Terjadi kesalahan'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-surface-secondary p-6 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight">Tambah User</h1>
            <p className="text-brand-ink-light text-sm mt-1">Standar form input sistem manajemen pengguna</p>
          </div>
          <Button
            type="button"
            onClick={() => router.back()}
            variant="outline"
            className="active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-brand-primary disabled:opacity-50"
          >
            Batal
          </Button>
        </div>

        <div className="bg-brand-surface rounded-xl shadow-xs border border-brand-line p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="user-name" className="block text-xs font-medium text-brand-ink mb-1.5">Nama Lengkap</label>
              <input
                id="user-name"
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                className="w-full h-10 px-3.5 py-2 border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary placeholder:text-brand-ink-light/50"
                placeholder="Masukkan nama"
              />
            </div>

            <div>
              <label htmlFor="user-email" className="block text-xs font-medium text-brand-ink mb-1.5">Email</label>
              <input
                id="user-email"
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full h-10 px-3.5 py-2 border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary placeholder:text-brand-ink-light/50"
                placeholder="email@stackplus.studio"
              />
            </div>

            <div>
              <label htmlFor="user-password" className="block text-xs font-medium text-brand-ink mb-1.5">Password</label>
              <input
                id="user-password"
                type="password"
                name="password"
                required
                value={formData.password}
                onChange={handleChange}
                className="w-full h-10 px-3.5 py-2 border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary placeholder:text-brand-ink-light/50"
                placeholder="Minimal 6 karakter"
              />
            </div>

            <div>
              <label htmlFor="user-role" className="block text-xs font-medium text-brand-ink mb-1.5">Role Akses</label>
              <select
                id="user-role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full h-10 px-3.5 border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                <option value="USER">User Reguler</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </div>

            <div className="pt-4 border-t border-brand-line flex justify-end">
              <Button
                type="submit"
                disabled={loading}
                className="active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-brand-primary disabled:opacity-50"
              >
                <span className="whitespace-nowrap">{loading ? 'Menyimpan…' : 'Simpan Data'}</span>
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
