import type { Server } from 'node:http';
import { match } from './matchers';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Role } from '@cahyodev/database';
import { hash } from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';
import { tokenHash } from '../src/auth/auth.service';
import {
  database,
  EMPLOYEE,
  OTHER_EMPLOYEE,
  OTHER_TENANT,
  TENANT,
  USER,
} from './helpers';

type Account = {
  id: string;
  email: string;
  password: string;
  role: Role;
  tenantId: string | null;
  status: boolean;
  deletedAt: Date | null;
  mustChangePassword: boolean;
  tenant: {
    id: string;
    name: string;
    isActive: boolean;
    deletedAt: null;
  } | null;
  employee: { id: string; fullName: string; deletedAt: null };
};
type Session = {
  id: string;
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  user: Account;
};
describe('kontrak keamanan HTTP dengan database mock', () => {
  let app: INestApplication<Server>;
  let db: ReturnType<typeof database>;
  let jwt: JwtService;
  let password: string;
  let owner: Account;
  let accounts: Map<string, Account>;
  let sessions: Map<string, Session>;

  beforeAll(async () => {
    password = await hash('password-uji-123', 10);
  });
  beforeEach(async () => {
    db = database();
    jwt = new JwtService();
    accounts = new Map();
    sessions = new Map();
    owner = {
      id: USER,
      email: 'owner@example.test',
      password,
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
      employee: { id: EMPLOYEE, fullName: 'Pemilik uji', deletedAt: null },
    };
    accounts.set(owner.id, owner);
    db.user.findFirst.mockImplementation(
      (input: {
        where: { id?: string; email?: string; tenantId?: string };
      }) => {
        const account = input.where.id
          ? accounts.get(input.where.id)
          : [...accounts.values()].find(
              (item) => item.email === input.where.email,
            );
        return Promise.resolve(
          account &&
            (!input.where.tenantId || account.tenantId === input.where.tenantId)
            ? account
            : null,
        );
      },
    );
    db.user.findMany.mockResolvedValue([
      { id: USER, email: owner.email, role: owner.role, status: true },
    ]);
    db.user.count.mockResolvedValue(1);
    db.authSession.findFirst.mockImplementation(
      (input: { where: { id: string; userId: string } }) => {
        const item = sessions.get(input.where.id);
        return Promise.resolve(
          item &&
            item.userId === input.where.userId &&
            !item.revokedAt &&
            item.expiresAt > new Date()
            ? item
            : null,
        );
      },
    );
    db.authSession.create.mockImplementation(
      (input: { data: Omit<Session, 'revokedAt' | 'user'> }) => {
        const account = accounts.get(input.data.userId);
        if (!account) throw new Error('Test account missing.');
        sessions.set(input.data.id, {
          ...input.data,
          user: account,
          revokedAt: null,
        });
        return Promise.resolve({ id: input.data.id });
      },
    );
    db.authSession.updateMany.mockImplementation(
      (input: {
        where: { id?: string; userId?: string; refreshTokenHash?: string };
        data: { revokedAt?: Date; refreshTokenHash?: string };
      }) => {
        let count = 0;
        for (const item of sessions.values()) {
          if (
            (input.where.id && item.id !== input.where.id) ||
            (input.where.userId && item.userId !== input.where.userId) ||
            (input.where.refreshTokenHash &&
              item.refreshTokenHash !== input.where.refreshTokenHash) ||
            item.revokedAt
          )
            continue;
          Object.assign(item, input.data);
          count++;
        }
        return Promise.resolve({ count });
      },
    );
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(db)
      .compile();
    app = module.createNestApplication();
    app.useLogger(false);
    configureApp(app);
    await app.init();
  });
  afterEach(async () => {
    await app.close();
  });

  function bearer(role: Role = 'COMPANY_ADMIN', extra: Partial<Account> = {}) {
    const user: Account = { ...owner, id: randomUUID(), role, ...extra };
    if (role === 'SUPER_ADMIN') {
      user.tenantId = null;
      user.tenant = null;
    }
    accounts.set(user.id, user);
    const sid = randomUUID();
    sessions.set(sid, {
      id: sid,
      userId: user.id,
      refreshTokenHash: 'f'.repeat(64),
      expiresAt: new Date(Date.now() + 604800000),
      revokedAt: null,
      user,
    });
    return jwt.sign(
      { sub: user.id, sid, tenantId: user.tenantId, kind: 'access' },
      {
        secret: process.env.JWT_SECRET,
        issuer: 'stackplus-hris',
        audience: 'stackplus-web',
        algorithm: 'HS256',
        expiresIn: 900,
      },
    );
  }
  const auth = (token: string) => 'Bearer ' + token;

  it.each([
    '/users',
    '/employees',
    '/attendances',
    '/leaves',
    '/payroll',
    '/performance',
    '/taxes/config',
    '/recruitment',
    '/tenants',
    '/dashboard/summary',
    '/auth/profile',
  ])('mengunci %s tanpa sesi', async (path) => {
    await request(app.getHttpServer()).get(path).expect(401);
  });
  it('health publik memakai format readiness dan Helmet', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-request-id']).toBeDefined();
    expect(response.body as unknown).toMatchObject({
      status: 'ok',
      info: { database: { status: 'up' } },
    });
  });
  it('health 503 tidak membocorkan pesan koneksi database', async () => {
    db.$queryRaw.mockRejectedValue(new Error('private-connection-string'));
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(503);
    expect(JSON.stringify(response.body)).not.toContain(
      'private-connection-string',
    );
  });
  it.each([
    ['COMPANY_ADMIN', 200],
    ['HR_ADMIN', 200],
    ['FINANCE_ADMIN', 403],
    ['MANAGER', 200],
    ['EMPLOYEE', 403],
    ['SUPER_ADMIN', 403],
  ] as const)(
    'menerapkan kebijakan karyawan untuk %s',
    async (role, status) => {
      await request(app.getHttpServer())
        .get('/employees')
        .set('Authorization', auth(bearer(role)))
        .expect(status);
    },
  );
  it.each([
    ['COMPANY_ADMIN', 200],
    ['HR_ADMIN', 200],
    ['FINANCE_ADMIN', 200],
    ['MANAGER', 403],
    ['EMPLOYEE', 403],
    ['SUPER_ADMIN', 403],
  ] as const)('menerapkan kebijakan payroll untuk %s', async (role, status) => {
    await request(app.getHttpServer())
      .get('/payroll')
      .set('Authorization', auth(bearer(role)))
      .expect(status);
  });
  it('tenant platform hanya dapat dikelola admin platform', async () => {
    await request(app.getHttpServer())
      .get('/tenants')
      .set('Authorization', auth(bearer('COMPANY_ADMIN')))
      .expect(403);
    await request(app.getHttpServer())
      .get('/tenants')
      .set('Authorization', auth(bearer('SUPER_ADMIN')))
      .expect(200);
  });
  it('menolak tenant dari query yang tidak sesuai akun', async () => {
    await request(app.getHttpServer())
      .get('/employees?tenantId=' + OTHER_TENANT)
      .set('Authorization', auth(bearer()))
      .expect(403);
    expect(db.employee.findMany).not.toHaveBeenCalled();
  });
  it('ID asing tidak ditemukan di dalam tenant pengguna', async () => {
    await request(app.getHttpServer())
      .get('/employees/' + OTHER_EMPLOYEE)
      .set('Authorization', auth(bearer()))
      .expect(404);
    expect(db.employee.findFirst).toHaveBeenCalledWith(
      match.object({
        where: match.object({
          id: OTHER_EMPLOYEE,
          tenantId: TENANT,
          deletedAt: null,
        }),
      }),
    );
  });
  it('mencegah IDOR pada detail akun', async () => {
    await request(app.getHttpServer())
      .get('/users/' + USER)
      .set('Authorization', auth(bearer('EMPLOYEE')))
      .expect(403);
  });
  it('mengembalikan metadata dan membatasi halaman', async () => {
    const response = await request(app.getHttpServer())
      .get('/users?page=2&limit=10')
      .set('Authorization', auth(bearer()))
      .expect(200);
    expect(response.body as unknown).toMatchObject({
      data: [{ id: USER }],
      meta: { total: 1, page: 2, limit: 10, totalPages: 1 },
    });
    expect(response.headers['x-pagination']).toBeDefined();
    expect(JSON.stringify(response.body)).not.toContain(password);
    expect(db.user.findMany).toHaveBeenCalledWith(
      match.object({
        take: 10,
        skip: 10,
        where: { tenantId: TENANT, deletedAt: null },
      }),
    );
  });
  it.each(['limit=101', 'page=0', 'limit=abc', 'page=1&unknown=1'])(
    'menolak pagination atau query tidak valid: %s',
    async (query) => {
      await request(app.getHttpServer())
        .get('/employees?' + query)
        .set('Authorization', auth(bearer()))
        .expect(400);
      expect(db.employee.findMany).not.toHaveBeenCalled();
    },
  );
  it('menolak UUID yang tidak valid', async () => {
    await request(app.getHttpServer())
      .get('/employees/invalid-id')
      .set('Authorization', auth(bearer()))
      .expect(400);
  });
  it('menolak mass assignment role pada registrasi', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        companyName: 'Perusahaan uji',
        subdomain: 'uji-tenant',
        adminEmail: 'new@example.test',
        adminPassword: 'password-uji-123',
        role: 'SUPER_ADMIN',
      })
      .expect(400);
    expect(db.tenant.create).not.toHaveBeenCalled();
  });
  it('menolak reset password berdasarkan email saja', async () => {
    await request(app.getHttpServer())
      .patch('/auth/reset-password')
      .send({ email: owner.email, newPassword: 'password-baru-123' })
      .expect(400);
    expect(db.user.update).not.toHaveBeenCalled();
  });
  it('menolak password yang melebihi batas byte bcrypt', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        companyName: 'Perusahaan uji',
        subdomain: 'uji-tenant',
        adminEmail: 'new@example.test',
        adminPassword: '字'.repeat(30),
      })
      .expect(400);
  });
  it('finance dapat membaca konfigurasi tetapi tidak mengubahnya', async () => {
    db.taxBpjsConfig.upsert.mockResolvedValue({
      id: USER,
      bpjsKesehatan: 1,
      bpjsKetenagakerjaan: 2,
      ptkpDasar: 54000000,
      ptkpDasarRupiah: BigInt(54000000),
    });
    const token = auth(bearer('FINANCE_ADMIN'));
    await request(app.getHttpServer())
      .get('/taxes/config')
      .set('Authorization', token)
      .expect(200);
    await request(app.getHttpServer())
      .put('/taxes/config')
      .set('Authorization', token)
      .send({ bpjsKesehatan: 1, bpjsKetenagakerjaan: 2, ptkpDasar: 54000000 })
      .expect(403);
  });
  it('membatasi manajer ke tim pada query database', async () => {
    await request(app.getHttpServer())
      .get('/employees')
      .set('Authorization', auth(bearer('MANAGER')))
      .expect(200);
    expect(db.employee.findMany).toHaveBeenCalledWith(
      match.object({
        where: match.object({
          tenantId: TENANT,
          OR: [{ id: EMPLOYEE }, { managerId: EMPLOYEE }],
        }),
      }),
    );
  });
  it('menolak mutasi cookie dari origin asing atau tanpa Origin', async () => {
    const cookie = 'token=' + bearer();
    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Cookie', cookie)
      .set('Origin', 'https://example.test')
      .expect(403);
    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Cookie', cookie)
      .expect(403);
  });
  it('login menggunakan cookie HttpOnly dan tidak mengirim token pada body', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: owner.email, password: 'password-uji-123' })
      .expect(200);
    const cookies = response.headers['set-cookie'] as unknown as string[];
    expect(
      cookies.some(
        (value) =>
          value.startsWith('token=') &&
          value.includes('HttpOnly') &&
          value.includes('SameSite=Lax'),
      ),
    ).toBe(true);
    expect(
      cookies.some(
        (value) =>
          value.startsWith('refresh_token=') && value.includes('HttpOnly'),
      ),
    ).toBe(true);
    expect(response.body as unknown).toMatchObject({
      data: { user: { role: 'COMPANY_ADMIN' } },
    });
    expect(response.body as unknown).not.toHaveProperty('data.access_token');
    expect(response.body as unknown).not.toHaveProperty('data.refreshToken');
    expect(response.headers['cache-control']).toBe('no-store');
  });
  it('cookie production ditandai Secure', async () => {
    app.get(ConfigService).set('NODE_ENV', 'production');
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: owner.email, password: 'password-uji-123' })
      .expect(200);
    expect(
      (response.headers['set-cookie'] as unknown as string[]).every((value) =>
        value.includes('Secure'),
      ),
    ).toBe(true);
  });
  it('logout mencabut sesi sehingga access token lama tidak berlaku', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: owner.email, password: 'password-uji-123' })
      .expect(200);
    const cookies = (login.headers['set-cookie'] as unknown as string[])
      .map((value) => value.split(';')[0])
      .join('; ');
    await request(app.getHttpServer())
      .get('/auth/profile')
      .set('Cookie', cookies)
      .expect(200);
    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Origin', 'http://localhost:3000')
      .set('Cookie', cookies)
      .expect(200);
    await request(app.getHttpServer())
      .get('/auth/profile')
      .set('Cookie', cookies)
      .expect(401);
  });
  it('refresh merotasi hash dan penggunaan ulang mencabut sesi', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: owner.email, password: 'password-uji-123' })
      .expect(200);
    const oldCookies = (login.headers['set-cookie'] as unknown as string[])
      .map((value) => value.split(';')[0])
      .join('; ');
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .set('Origin', 'http://localhost:3000')
      .set('Cookie', oldCookies)
      .send({})
      .expect(200);
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .set('Origin', 'http://localhost:3000')
      .set('Cookie', oldCookies)
      .send({})
      .expect(401);
    expect(
      [...sessions.values()].every((item) => item.revokedAt instanceof Date),
    ).toBe(true);
  });
  it('password sementara hanya mengizinkan profil, logout, dan perubahan password', async () => {
    const token = auth(bearer('EMPLOYEE', { mustChangePassword: true }));
    await request(app.getHttpServer())
      .get('/auth/profile')
      .set('Authorization', token)
      .expect(200);
    await request(app.getHttpServer())
      .get('/attendances')
      .set('Authorization', token)
      .expect(403);
  });
  it('membatasi login ke lima percobaan per menit', async () => {
    for (let attempt = 0; attempt < 5; attempt++)
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: owner.email, password: 'password-salah' })
        .expect(401);
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: owner.email, password: 'password-salah' })
      .expect(429);
  });
  it('tidak lagi menghasilkan payroll berdasarkan nama jabatan', async () => {
    db.tenant.findFirst.mockResolvedValue({
      plan: 'TRIAL',
      isActive: true,
      deletedAt: null,
      trialEndsAt: new Date(Date.now() + 86400000),
      subscriptionEnd: null,
    });
    const response = await request(app.getHttpServer())
      .post('/payroll/generate')
      .set('Authorization', auth(bearer()))
      .send({ tenantId: TENANT, period: 'November 2026' })
      .expect(422);
    expect(response.body as unknown).toMatchObject({
      code: 'PAYROLL_ENGINE_NOT_READY',
    });
    expect(db.payroll.create).not.toHaveBeenCalled();
  });
  it('menolak transaksi absensi dan payroll dengan HTTP 402 saat langganan kedaluwarsa', async () => {
    db.tenant.findFirst.mockResolvedValue({
      plan: 'TRIAL',
      isActive: true,
      deletedAt: null,
      trialEndsAt: new Date(Date.now() - 1000),
      subscriptionEnd: null,
    });
    const attRes = await request(app.getHttpServer())
      .post('/attendances')
      .set('Authorization', auth(bearer()))
      .send({ date: '2026-12-21', status: 'PRESENT' })
      .expect(402);
    expect(attRes.body as unknown).toMatchObject({
      code: 'SUBSCRIPTION_EXPIRED',
    });
    expect(db.attendance.create).not.toHaveBeenCalled();

    const payRes = await request(app.getHttpServer())
      .post('/payroll/generate')
      .set('Authorization', auth(bearer()))
      .send({ tenantId: TENANT, period: 'Desember 2026' })
      .expect(402);
    expect(payRes.body as unknown).toMatchObject({
      code: 'SUBSCRIPTION_EXPIRED',
    });
  });
  it('menolak absensi di luar radius geofence dengan HTTP 422 tanpa menulis record yatim', async () => {
    db.employee.findFirst.mockResolvedValue({
      id: EMPLOYEE,
      tenantId: TENANT,
      userId: USER,
      managerId: null,
      fullName: 'Karyawan uji',
      position: 'Staff',
    });
    db.tenant.findFirst.mockResolvedValue({
      plan: 'TRIAL',
      isActive: true,
      deletedAt: null,
      trialEndsAt: new Date(Date.now() + 86400000),
      subscriptionEnd: null,
    });
    db.officeLocation.findFirst.mockResolvedValue({
      id: 'loc-1',
      tenantId: TENANT,
      name: 'Kantor Pusat',
      latitude: -6.2,
      longitude: 106.816666,
      geofenceRadiusMeters: 50,
      timezone: 'Asia/Jakarta',
      isActive: true,
    });

    const response = await request(app.getHttpServer())
      .post('/attendances')
      .set('Authorization', auth(bearer('EMPLOYEE')))
      .send({
        latitude: -6.2 + 0.00108,
        longitude: 106.816666,
      })
      .expect(422);
    expect(response.body as unknown).toMatchObject({
      code: 'OUT_OF_GEOFENCE_RADIUS',
      message: 'Anda berada di luar jangkauan lokasi kantor (120m).',
    });
    expect(db.attendance.create).not.toHaveBeenCalled();
  });
  it('tidak menyamarkan kegagalan database sebagai respons sukses', async () => {
    db.user.findMany.mockRejectedValue(new Error('private-sql-path'));
    const response = await request(app.getHttpServer())
      .get('/users')
      .set('Authorization', auth(bearer()))
      .expect(500);
    expect(JSON.stringify(response.body)).not.toContain('private-sql-path');
  });
  it('menyimpan hash refresh yang berbeda dari token cookie', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: owner.email, password: 'password-uji-123' })
      .expect(200);
    const refresh = (
      response.headers['set-cookie'] as unknown as string[]
    ).find((value) => value.startsWith('refresh_token='));
    const token = refresh?.split(';')[0].slice('refresh_token='.length);
    expect(token).toBeDefined();
    expect([...sessions.values()][0].refreshTokenHash).toBe(
      tokenHash(decodeURIComponent(token ?? '')),
    );
  });
});
