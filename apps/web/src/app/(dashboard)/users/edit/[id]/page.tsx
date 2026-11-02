'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { toast } from 'react-hot-toast';

export default function EditUserPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id;

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'USER',
  });

  useEffect(() => {
    // Tarik data lama untuk mengisi form
    const fetchUser = async () => {
      try {
        const res = await api.get(`/users/${userId}`);
        setFormData({
          name: res.data.name || '',
          email: res.data.email || '',
          password: '', // Kosongkan agar tidak terisi hash
          role: res.data.role || 'USER',
        });
      } catch {
        toast.error('Gagal mengambil data user');
        router.push('/dashboard/users');
      } finally {
        setFetching(false);
      }
    };
    if (userId) fetchUser();
  }, [userId, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.patch(`/users/${userId}`, formData);
      toast.success('Berhasil memperbarui data');
      router.push('/dashboard/users');
    } catch (error: any) {
      toast.error('Gagal: ' + (error.response?.data?.message || 'Terjadi kesalahan'));
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="min-h-screen bg-brand-surface-secondary flex items-center justify-center p-8">
        <p className="text-brand-ink-light text-sm font-medium">Memuat data…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-surface-secondary p-6 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight">Edit User</h1>
            <p className="text-brand-ink-light text-sm mt-1">Perbarui data kredensial dan hak akses anggota</p>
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
              <label htmlFor="edit-name" className="block text-xs font-medium text-brand-ink mb-1.5">Nama Lengkap</label>
              <input
                id="edit-name"
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                className="w-full h-10 px-3.5 py-2 border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              />
            </div>

            <div>
              <label htmlFor="edit-email" className="block text-xs font-medium text-brand-ink mb-1.5">Email</label>
              <input
                id="edit-email"
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full h-10 px-3.5 py-2 border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              />
            </div>

            <div>
              <label htmlFor="edit-password" className="block text-xs font-medium text-brand-ink mb-1.5">Password Baru (Opsional)</label>
              <input
                id="edit-password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full h-10 px-3.5 py-2 border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary placeholder:text-brand-ink-light/50"
                placeholder="Isi jika ingin mengganti password"
              />
            </div>

            <div>
              <label htmlFor="edit-role" className="block text-xs font-medium text-brand-ink mb-1.5">Role Akses</label>
              <select
                id="edit-role"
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
                <span className="whitespace-nowrap">{loading ? 'Menyimpan…' : 'Simpan Perubahan'}</span>
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
