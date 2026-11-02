'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { api } from '@/lib/axios';
import { Button } from '@/components/ui/button';

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch {
      toast.error('Gagal mengambil data user');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Yakin ingin menghapus user ${name}?`)) {
      try {
        await api.delete(`/users/${id}`);
        toast.success('User berhasil dihapus');
        fetchUsers();
      } catch {
        toast.error('Gagal menghapus user');
      }
    }
  };

  return (
    <div className="min-h-screen bg-brand-surface-secondary p-6 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight">Manajemen User</h1>
            <p className="text-brand-ink-light text-sm mt-1">Blueprint CRUD Core Engine</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary active:scale-[0.98]">
              <Button variant="outline">Kembali</Button>
            </Link>
            <Link href="/dashboard/users/create" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary active:scale-[0.98]">
              <Button>+ Tambah User Baru</Button>
            </Link>
          </div>
        </div>

        <div className="bg-brand-surface rounded-xl shadow-xs border border-brand-line overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-brand-ink">
              <thead className="bg-brand-surface-secondary/60 border-b border-brand-line text-xs text-brand-ink-dark">
                <tr>
                  <th className="px-6 py-3.5 font-medium">Nama</th>
                  <th className="px-6 py-3.5 font-medium">Email</th>
                  <th className="px-6 py-3.5 font-medium">Role</th>
                  <th className="px-6 py-3.5 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-line">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-brand-ink-light font-medium">Memuat data…</td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-brand-ink-light">Belum ada data user.</td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id} className="hover:bg-brand-surface-secondary/40 transition-colors">
                      <td className="px-6 py-4 font-medium text-brand-ink-dark">{user.name || '-'}</td>
                      <td className="px-6 py-4 text-brand-ink-light">{user.email}</td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-0.5 bg-brand-surface-secondary text-brand-ink-dark border border-brand-line text-xs font-medium rounded-full">
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={`/dashboard/users/edit/${user.id}`} className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary active:scale-[0.98]">
                            <Button variant="outline" size="sm">Edit</Button>
                          </Link>
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={loading}
                            className="disabled:opacity-50"
                            onClick={() => handleDelete(user.id, user.name)}
                          >
                            Hapus
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
