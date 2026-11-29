import { match } from '../../test/matchers';
import {
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash } from 'bcryptjs';
import { AuthService, tokenHash } from './auth.service';
import {
  actor,
  config,
  database,
  EMPLOYEE,
  OTHER_EMPLOYEE,
  prismaMock,
  SESSION,
  TENANT,
  USER,
} from '../../test/helpers';

describe('AuthService', () => {
  let passwordHash: string;
  beforeAll(async () => {
    passwordHash = await hash('password-uji-123', 10);
  });
  const account = (extra: Record<string, unknown> = {}) => ({
    id: USER,
    email: 'admin@example.test',
    password: passwordHash,
    role: 'COMPANY_ADMIN',
    tenantId: TENANT,
    status: true,
    deletedAt: null,
    mustChangePassword: false,
    tenant: {
      id: TENANT,
      name: 'Perusahaan uji',
      isActive: true,
      deletedAt: null,
    },
    employee: { id: EMPLOYEE, fullName: 'Pengguna uji', deletedAt: null },
    ...extra,
  });
  let db: ReturnType<typeof database>;
  let jwt: JwtService;
  let auth: AuthService;
  beforeEach(() => {
    db = database();
    jwt = new JwtService();
    auth = new AuthService(prismaMock(db), jwt, config());
    db.user.findFirst.mockResolvedValue(account());
  });
  async function session() {
    const result = await auth.login({
      email: 'admin@example.test',
      password: 'password-uji-123',
    });
    const claims = jwt.verify<{ sid: string }>(result.refreshToken, {
      secret: process.env.JWT_REFRESH_SECRET,
    });
    db.authSession.findFirst.mockResolvedValue({
      id: claims.sid,
      refreshTokenHash: tokenHash(result.refreshToken),
      user: account(),
    });
    return result;
  }

  it('menerbitkan token terpisah dan hanya menyimpan hash refresh', async () => {
    const result = await session();
    expect(result.user).not.toHaveProperty('password');
    expect(result.accessToken).not.toBe(result.refreshToken);
    expect(
      jwt.verify(result.accessToken, { secret: process.env.JWT_SECRET }),
    ).toMatchObject({ kind: 'access', sub: USER, tenantId: TENANT });
    expect(db.authSession.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          userId: USER,
          refreshTokenHash: tokenHash(result.refreshToken),
        }),
      }),
    );
  });
  it('menolak password salah', async () => {
    await expect(
      auth.login({ email: 'admin@example.test', password: 'password-salah' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(db.authSession.create).not.toHaveBeenCalled();
  });
  it.each([
    null,
    { status: false },
    { deletedAt: new Date() },
    { tenant: null },
    { tenant: { isActive: false, deletedAt: null } },
    { tenant: { isActive: true, deletedAt: new Date() } },
  ])('menolak akun tidak aktif', async (extra) => {
    db.user.findFirst.mockResolvedValue(extra === null ? null : account(extra));
    await expect(
      auth.login({ email: 'admin@example.test', password: 'password-uji-123' }),
    ).rejects.toThrow(UnauthorizedException);
  });
  it('mengizinkan admin platform tanpa tenant', async () => {
    db.user.findFirst.mockResolvedValue(
      account({
        role: 'SUPER_ADMIN',
        tenantId: null,
        tenant: null,
        employee: null,
      }),
    );
    await expect(
      auth.login({ email: 'admin@example.test', password: 'password-uji-123' }),
    ).resolves.toHaveProperty('user.role', 'SUPER_ADMIN');
  });
  it('merotasi refresh token secara atomik', async () => {
    const old = await session();
    const next = await auth.refresh(old.refreshToken);
    expect(next.refreshToken).not.toBe(old.refreshToken);
    expect(db.authSession.updateMany).toHaveBeenCalledWith(
      match.object({
        where: match.object({
          refreshTokenHash: tokenHash(old.refreshToken),
          revokedAt: null,
        }),
        data: { refreshTokenHash: tokenHash(next.refreshToken) },
      }),
    );
  });
  it('mencabut sesi saat refresh lama digunakan ulang', async () => {
    const old = await session();
    db.authSession.findFirst.mockResolvedValue({
      id: SESSION,
      refreshTokenHash: 'f'.repeat(64),
      user: account(),
    });
    await expect(auth.refresh(old.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(db.authSession.updateMany).toHaveBeenCalledWith(
      match.object({ data: { revokedAt: match.any(Date) } }),
    );
  });
  it('menolak rotasi yang kalah dalam request bersamaan', async () => {
    const old = await session();
    db.authSession.updateMany.mockResolvedValue({ count: 0 });
    await expect(auth.refresh(old.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });
  it.each([undefined, 'token-tidak-valid'])(
    'menolak token refresh tidak valid',
    async (token) => {
      await expect(auth.refresh(token)).rejects.toThrow(UnauthorizedException);
    },
  );
  it('menolak token access sebagai refresh', async () => {
    const old = await session();
    await expect(auth.refresh(old.accessToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });
  it('menolak sesi refresh yang sudah tidak tersedia', async () => {
    const old = await session();
    db.authSession.findFirst.mockResolvedValue(null);
    await expect(auth.refresh(old.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });
  it('menolak token ketika tenant sesi berubah', async () => {
    const old = await session();
    db.authSession.findFirst.mockResolvedValue({
      id: SESSION,
      refreshTokenHash: tokenHash(old.refreshToken),
      user: account({ tenantId: null }),
    });
    await expect(auth.refresh(old.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });
  it('mengakhiri sesi yang dibuktikan oleh refresh token', async () => {
    const old = await session();
    await auth.logout(old.refreshToken);
    expect(db.authSession.updateMany).toHaveBeenCalledWith(
      match.object({
        where: match.object({ userId: USER }),
        data: { revokedAt: match.any(Date) },
      }),
    );
  });
  it('logout tanpa token tetap idempoten', async () => {
    await expect(auth.logout()).resolves.toBeUndefined();
    expect(db.authSession.updateMany).not.toHaveBeenCalled();
  });
  it('membuat tenant dan pemilik dalam satu transaksi dengan trial', async () => {
    const result = await auth.registerTenant({
      companyName: 'Perusahaan uji',
      subdomain: 'perusahaan-uji',
      adminEmail: 'owner@example.test',
      adminPassword: 'password-uji-123',
    });
    expect(result).not.toHaveProperty('password');
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(db.tenant.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          plan: 'TRIAL',
          trialEndsAt: match.any(Date),
        }),
      }),
    );
    expect(db.user.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({ role: 'COMPANY_ADMIN' }),
      }),
    );
    expect(db.employee.create).toHaveBeenCalledTimes(1);
  });
  it('profil tidak mengembalikan hash atau token', async () => {
    const result = await auth.profile(actor());
    expect(result).toMatchObject({
      userId: USER,
      employee: { id: EMPLOYEE },
      tenant: { id: TENANT },
    });
    expect(result).not.toHaveProperty('password');
  });
  it('profil karyawan terhapus tidak ditampilkan', async () => {
    db.user.findFirst.mockResolvedValue(
      account({ employee: { id: EMPLOYEE, deletedAt: new Date() } }),
    );
    await expect(auth.profile(actor())).resolves.toHaveProperty(
      'employee',
      null,
    );
  });
  it('menolak profil akun yang sudah tidak ditemukan', async () => {
    db.user.findFirst.mockResolvedValue(null);
    await expect(auth.profile(actor())).rejects.toThrow(UnauthorizedException);
  });
  it('menolak penerbitan kode oleh peran selain pemilik', async () => {
    await expect(
      auth.issueReset(actor('EMPLOYEE'), {
        userId: OTHER_EMPLOYEE,
        currentPassword: 'password-uji-123',
      }),
    ).rejects.toThrow(ForbiddenException);
  });
  it('memerlukan password konfirmasi pemilik sebelum menerbitkan kode', async () => {
    await expect(
      auth.issueReset(actor(), {
        userId: OTHER_EMPLOYEE,
        currentPassword: 'password-salah',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
  it('tidak menerbitkan kode untuk akun di luar scope', async () => {
    db.user.findFirst
      .mockResolvedValueOnce(account())
      .mockResolvedValueOnce(null);
    await expect(
      auth.issueReset(actor(), {
        userId: OTHER_EMPLOYEE,
        currentPassword: 'password-uji-123',
      }),
    ).rejects.toThrow(NotFoundException);
  });
  it('menerbitkan kode acak sekali pakai dan mencatat aktor sebenarnya', async () => {
    db.user.findFirst
      .mockResolvedValueOnce(account())
      .mockResolvedValueOnce({ id: OTHER_EMPLOYEE });
    const result = await auth.issueReset(actor(), {
      userId: OTHER_EMPLOYEE,
      currentPassword: 'password-uji-123',
    });
    expect(result.token).toMatch(/^[a-f0-9]{64}$/);
    expect(db.passwordResetToken.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          tokenHash: tokenHash(result.token),
          userId: OTHER_EMPLOYEE,
        }),
      }),
    );
    expect(db.auditLog.create).toHaveBeenCalledWith(
      match.object({
        data: match.object({ actorId: USER, tenantId: TENANT }),
      }),
    );
  });
  it('menolak reset tanpa bukti kode', async () => {
    await expect(
      auth.resetPassword({
        token: 'a'.repeat(64),
        newPassword: 'password-baru-123',
      }),
    ).rejects.toThrow(UnauthorizedException);
    expect(db.user.update).not.toHaveBeenCalled();
  });
  it('menolak pemakaian kode yang sudah dikonsumsi request lain', async () => {
    db.passwordResetToken.findFirst.mockResolvedValue({
      id: SESSION,
      userId: USER,
    });
    db.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      auth.resetPassword({
        token: 'a'.repeat(64),
        newPassword: 'password-baru-123',
      }),
    ).rejects.toThrow(UnauthorizedException);
    expect(db.user.update).not.toHaveBeenCalled();
  });
  it('reset yang valid mencabut seluruh sesi', async () => {
    db.passwordResetToken.findFirst.mockResolvedValue({
      id: SESSION,
      userId: USER,
    });
    await auth.resetPassword({
      token: 'a'.repeat(64),
      newPassword: 'password-baru-123',
    });
    expect(db.user.update).toHaveBeenCalledWith(
      match.object({
        data: match.object({ mustChangePassword: false }),
      }),
    );
    expect(db.authSession.updateMany).toHaveBeenCalledWith(
      match.object({ where: { userId: USER, revokedAt: null } }),
    );
  });
  it('menolak perubahan password saat password lama salah', async () => {
    await expect(
      auth.changePassword(actor(), {
        currentPassword: 'password-salah',
        newPassword: 'password-baru-123',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
  it('menolak penggunaan password yang sama', async () => {
    await expect(
      auth.changePassword(actor(), {
        currentPassword: 'password-uji-123',
        newPassword: 'password-uji-123',
      }),
    ).rejects.toThrow(ForbiddenException);
  });
  it('perubahan password mengakhiri semua sesi lama', async () => {
    await auth.changePassword(actor(), {
      currentPassword: 'password-uji-123',
      newPassword: 'password-baru-123',
    });
    expect(db.authSession.updateMany).toHaveBeenCalledWith(
      match.object({
        where: { userId: USER, revokedAt: null },
        data: { revokedAt: match.any(Date) },
      }),
    );
  });

  it('revokes a bearer-only session using verified access proof', async () => {
    db.user.findFirst.mockResolvedValue(account());
    const result = await auth.login({
      email: 'person@example.test',
      password: 'password-uji-123',
    });
    await auth.logout(undefined, result.accessToken);
    expect(db.authSession.updateMany).toHaveBeenCalledWith(
      match.object({ where: match.object({ userId: USER, revokedAt: null }) }),
    );
  });
  it('ignores forged bearer logout proof', async () => {
    await auth.logout(undefined, 'forged');
    expect(db.authSession.updateMany).not.toHaveBeenCalled();
  });
});
