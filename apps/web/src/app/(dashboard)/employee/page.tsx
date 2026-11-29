'use client';

import { useEffect, useState } from 'react';
import { api, getAllPages } from '@/lib/axios';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';

interface TodayAttendance {
  id: string;
  date: string;
  checkIn?: string | null;
  checkOut?: string | null;
  status: string;
  location?: string | null;
}

// Koordinat Kantor Default (Kantor Pusat / Head Office)
const OFFICE_LAT = -6.1754;
const OFFICE_LNG = 106.8272;
const MAX_OFFICE_RADIUS_METERS = 500; // Radius kantor 500 meter

function calculateDistanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

export default function EmployeeDashboard() {
  const { session, loading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState<TodayAttendance | null>(null);
  const [totalPresentCount, setTotalPresentCount] = useState<number>(0);
  const [remainingLeave, setRemainingLeave] = useState<number>(12);
  const [leaveForm, setLeaveForm] = useState({ leaveType: 'Cuti Tahunan', startDate: '', endDate: '', reason: '' });

  // State Geolocation Validation (ATT-06)
  const [currentGps, setCurrentGps] = useState<{
    lat: number;
    lng: number;
    distanceMeters: number;
    isWithinOffice: boolean;
  } | null>(null);

  const currentTenantId = session?.tenant?.id;
  const currentEmployeeId = session?.employee?.id;
  const employeeName = session?.employee?.fullName || 'Karyawan StackPlus';
  const roleName = session?.role || 'Team Member';
  const todayFormatted = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  // Deteksi GPS di background saat halaman dimuat
  useEffect(() => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const distance = calculateDistanceInMeters(
            pos.coords.latitude,
            pos.coords.longitude,
            OFFICE_LAT,
            OFFICE_LNG
          );
          setCurrentGps({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            distanceMeters: distance,
            isWithinOffice: distance <= MAX_OFFICE_RADIUS_METERS,
          });
        },
        () => {},
        { timeout: 8000 }
      );
    }
  }, []);

  // Ambil riwayat presensi & saldo cuti karyawan
  const [revision, setRevision] = useState(0);
  const fetchDashboardData = () => setRevision(value => value + 1);
  useEffect(() => {
  const load = async () => {
    if (!currentEmployeeId || !currentTenantId) return;

    try {
      const [list, resBal] = await Promise.all([
        getAllPages<TodayAttendance>('/attendances', { employeeId: currentEmployeeId }),
        api.get(`/leaves/balance?employeeId=${currentEmployeeId}&tenantId=${currentTenantId}`),
      ]);
      const presentCount = list.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
      setTotalPresentCount(presentCount);

      const todayDateStr = new Date().toISOString().split('T')[0];
      const foundToday = list.find((a) => {
        const itemDateStr = new Date(a.date).toISOString().split('T')[0];
        return itemDateStr === todayDateStr;
      });

      setTodayAttendance(foundToday || null);

      if (resBal.data?.balance !== undefined) {
        setRemainingLeave(resBal.data.balance);
      }
    } catch {
      // Gagal mengambil data
    }
  };
    if (!loading && currentEmployeeId) void load();
  }, [loading, currentEmployeeId, currentTenantId, revision]);

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-12">
        <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full motion-safe:animate-spin mb-4" />
        <p className="text-brand-ink font-medium text-sm">Sinkronisasi Ruang Kerja…</p>
      </div>
    );
  }

  // Check-In dengan Deteksi & Validasi Geolocation GPS (ATT-06)
  const handleCheckIn = async () => {
    if (!currentTenantId || !currentEmployeeId) return toast.error('Sesi tidak valid');

    setIsSubmitting(true);

    const performCheckIn = async (locationStr: string) => {
      try {
        await api.post('/attendances', {
          tenantId: currentTenantId,
          employeeId: currentEmployeeId,
          date: new Date().toISOString().split('T')[0],
          checkIn: new Date().toISOString(),
          status: 'PRESENT',
          location: locationStr,
        });
        toast.success(`Check-In berhasil (${locationStr})`);
        fetchDashboardData();
      } catch {
        toast.error('Gagal mencatat kehadiran');
      } finally {
        setIsSubmitting(false);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const distance = calculateDistanceInMeters(lat, lng, OFFICE_LAT, OFFICE_LNG);
          const inRadius = distance <= MAX_OFFICE_RADIUS_METERS;

          setCurrentGps({
            lat,
            lng,
            distanceMeters: distance,
            isWithinOffice: inRadius,
          });

          const distanceLabel = distance < 1000 ? `${distance} m` : `${(distance / 1000).toFixed(1)} km`;
          const locString = `GPS (${distanceLabel} dari kantor, ${inRadius ? 'Valid Radius Kantor' : 'Presensi WFH/Remote'})`;

          performCheckIn(locString);
        },
        () => {
          performCheckIn('Web Portal (GPS Dinonaktifkan)');
        },
        { timeout: 7000 }
      );
    } else {
      performCheckIn('Web Portal (Browser tanpa GPS)');
    }
  };

  const handleCheckOut = async () => {
    if (!todayAttendance?.id) return toast.error('Data check-in tidak ditemukan');

    setIsSubmitting(true);
    try {
      await api.patch(`/attendances/${todayAttendance.id}`, {
        checkOut: new Date().toISOString(),
      });
      toast.success('Presensi kepulangan (Check-Out) berhasil dicatat');
      fetchDashboardData();
    } catch {
      toast.error('Gagal mencatat check-out');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTenantId || !currentEmployeeId) return toast.error('Sesi tidak valid');

    setIsSubmitting(true);
    try {
      await api.post('/leaves', {
        tenantId: currentTenantId,
        employeeId: currentEmployeeId,
        ...leaveForm,
      });
      toast.success('Pengajuan cuti berhasil dikirim ke HR');
      setLeaveForm({ leaveType: 'Cuti Tahunan', startDate: '', endDate: '', reason: '' });
      fetchDashboardData();
    } catch {
      toast.error('Gagal memproses pengajuan cuti');
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasCheckedIn = !!todayAttendance?.checkIn;
  const hasCheckedOut = !!todayAttendance?.checkOut;

  const checkInTimeStr = todayAttendance?.checkIn
    ? new Date(todayAttendance.checkIn).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : '';

  const checkOutTimeStr = todayAttendance?.checkOut
    ? new Date(todayAttendance.checkOut).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* HEADER SECTION */}
      <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="inline-block text-xs font-medium text-brand-primary bg-brand-primary-light px-2.5 py-0.5 rounded-md mb-2">
            {roleName}
          </span>
          <h1 className="text-xl md:text-2xl font-semibold text-brand-ink-dark tracking-tight">
            Selamat datang, {employeeName.split(' ')[0]}
          </h1>
        </div>
        <div className="text-left md:text-right">
          <p className="text-xs text-brand-ink-light">Hari ini</p>
          <p className="text-sm font-medium text-brand-ink-dark">{todayFormatted}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* WIDGET KIRI: PRESENSI TERMINAL */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base md:text-lg font-semibold text-brand-ink-dark">Terminal Kehadiran</h2>

              {/* Badge Validasi Radius Geolocation (ATT-06) */}
              {currentGps ? (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                  currentGps.isWithinOffice
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-brand-primary-light text-brand-primary border-brand-line'
                }`}>
                  {currentGps.isWithinOffice ? 'Dalam radius kantor' : `${(currentGps.distanceMeters / 1000).toFixed(1)} km (WFH)`}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 bg-brand-surface-secondary text-brand-ink-light rounded-full text-xs font-medium border border-brand-line">
                  Mencari lokasi…
                </span>
              )}
            </div>

            {/* Status Hari Ini Banner */}
            <div className="mb-6 p-4 rounded-lg bg-brand-surface-secondary border border-brand-line text-sm">
              {!hasCheckedIn ? (
                <p className="font-medium text-brand-ink">Anda belum melakukan check-in hari ini.</p>
              ) : !hasCheckedOut ? (
                <div>
                  <p className="font-medium text-emerald-700">Masuk: <span className="underline tabular-nums">{checkInTimeStr}</span> (Aktif bertugas)</p>
                  {todayAttendance?.location && (
                    <p className="text-xs text-brand-ink-light mt-1">{todayAttendance.location}</p>
                  )}
                </div>
              ) : (
                <p className="font-medium text-brand-primary tabular-nums">Selesai: Masuk {checkInTimeStr}, Pulang {checkOutTimeStr}</p>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {/* Tombol Check-In */}
              <button
                type="button"
                onClick={handleCheckIn}
                disabled={isSubmitting || hasCheckedIn}
                className={`w-full h-11 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 active:scale-[0.98] ${
                  hasCheckedIn
                    ? 'bg-brand-surface-secondary text-brand-ink-light border border-brand-line cursor-not-allowed opacity-60'
                    : 'bg-brand-primary text-white hover:bg-brand-primary-hover'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                <span className="whitespace-nowrap">{hasCheckedIn ? `Sudah Masuk (${checkInTimeStr})` : 'Check-In Masuk (GPS Validated)'}</span>
              </button>

              {/* Tombol Check-Out */}
              <button
                type="button"
                onClick={handleCheckOut}
                disabled={isSubmitting || !hasCheckedIn || hasCheckedOut}
                className={`w-full h-11 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 active:scale-[0.98] ${
                  !hasCheckedIn || hasCheckedOut
                    ? 'bg-brand-surface-secondary text-brand-ink-light border border-brand-line cursor-not-allowed opacity-60'
                    : 'bg-brand-ink-dark text-brand-surface hover:opacity-90'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="whitespace-nowrap">{hasCheckedOut ? `Sudah Pulang (${checkOutTimeStr})` : 'Check-Out Pulang'}</span>
              </button>
            </div>
          </div>

          {/* MINI STATS WIDGET DINAMIS */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-5">
              <p className="text-xs text-brand-ink-light mb-1">Sisa Cuti Aktif</p>
              <p className="text-2xl font-semibold text-brand-ink-dark tabular-nums">{remainingLeave} <span className="text-sm font-normal text-brand-ink-light">Hari</span></p>
            </div>
            <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-5">
              <p className="text-xs text-brand-ink-light mb-1">Total Kehadiran</p>
              <p className="text-2xl font-semibold text-emerald-600 tabular-nums">{totalPresentCount} <span className="text-sm font-normal text-brand-ink-light">Hari</span></p>
            </div>
          </div>
        </div>

        {/* WIDGET KANAN: FORM CUTI CEPAT */}
        <div className="lg:col-span-7">
          <div className="bg-brand-surface border border-brand-line rounded-xl shadow-xs p-6 md:p-8">
            <h2 className="text-base md:text-lg font-semibold text-brand-ink-dark mb-1">Pengajuan Cuti Cepat</h2>
            <p className="text-brand-ink-light text-sm mb-6">Ajukan permohonan izin atau libur tahunan langsung ke manajemen.</p>

            <form onSubmit={handleLeaveSubmit} className="space-y-4">
              <div>
                <label htmlFor="leave-type" className="block text-xs font-medium text-brand-ink mb-1.5">Tipe Cuti</label>
                <select
                  id="leave-type"
                  value={leaveForm.leaveType}
                  onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
                  className="w-full h-10 px-3.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                >
                  <option value="Cuti Tahunan">Cuti Tahunan</option>
                  <option value="Sakit">Sakit / Istirahat Medis</option>
                  <option value="Izin Mendesak">Izin Keperluan Mendesak</option>
                  <option value="Cuti Menikah/Melahirkan">Cuti Spesial</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="start-date" className="block text-xs font-medium text-brand-ink mb-1.5">Tanggal Mulai</label>
                  <input
                    id="start-date"
                    type="date"
                    required
                    value={leaveForm.startDate}
                    onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                    className="w-full h-10 px-3.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="end-date" className="block text-xs font-medium text-brand-ink mb-1.5">Tanggal Berakhir</label>
                  <input
                    id="end-date"
                    type="date"
                    required
                    value={leaveForm.endDate}
                    onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                    className="w-full h-10 px-3.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="leave-reason" className="block text-xs font-medium text-brand-ink mb-1.5">Alasan Pengajuan</label>
                <textarea
                  id="leave-reason"
                  rows={3}
                  required
                  placeholder="Jelaskan kebutuhan cuti Anda…"
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-line-strong rounded-lg text-sm text-brand-ink-dark placeholder:text-brand-ink-light/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 bg-brand-ink-dark text-brand-surface font-medium rounded-lg text-sm hover:opacity-90 active:scale-[0.98] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 disabled:opacity-50"
              >
                <span className="whitespace-nowrap">{isSubmitting ? 'Mengirim pengajuan...' : 'Kirim pengajuan cuti'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
