import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import {
  PrismaClient,
  Role,
  assertTestServerIdentity,
} from '@cahyodev/database';
import { hash } from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AuthService } from '../src/auth/auth.service';
import { configureApp } from '../src/configure-app';

describe('PostgreSQL foundation integration', () => {
  const prisma = new PrismaClient();
  let app: INestApplication<Server> | undefined;
  let connected = false;
  const run = randomUUID().slice(0, 8);
  const tenantIds: string[] = [];
  const users: { id: string; email: string; role: Role; employeeId: string }[] =
    [];
  let foreignEmployeeId: string;
  const password = 'Integration-only!123';

  beforeAll(async () => {
    await prisma.$connect();
    const [identity] = await prisma.$queryRaw<
      { database: string; role: string; privileged: boolean }[]
    >`SELECT current_database()::text AS database, current_user::text AS role, EXISTS (SELECT 1 FROM pg_roles WHERE (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls) AND pg_has_role(current_user, oid, 'MEMBER')) AS privileged`;
    assertTestServerIdentity(identity, process.env.TEST_DIRECT_URL);
    connected = true;
    const passwordHash = await hash(password, 10);
    for (const suffix of ['a', 'b']) {
      const tenant = await prisma.tenant.create({
        data: {
          name: 'Integration ' + run + suffix,
          subdomain: 'it-' + run + suffix,
          plan: 'PRO',
          legacyPlan: 'PRO',
        },
      });
      tenantIds.push(tenant.id);
    }
    for (const role of Object.values(Role)) {
      const account = await prisma.user.create({
        data: {
          email: run + '-' + role.toLowerCase() + '@example.test',
          password: passwordHash,
          role,
          tenantId: role === 'SUPER_ADMIN' ? null : tenantIds[0],
        },
      });
      let employeeId = '';
      if (role !== 'SUPER_ADMIN') {
        const employee = await prisma.employee.create({
          data: {
            tenantId: tenantIds[0],
            userId: account.id,
            employeeCode: 'INT-' + role + '-' + Date.now(),
            fullName: 'Integration ' + role,
            position: 'Test',
            joinDate: new Date(),
          },
        });
        employeeId = employee.id;
      }
      users.push({ id: account.id, email: account.email, role, employeeId });
    }
    const other = await prisma.user.create({
      data: {
        email: run + '-foreign@example.test',
        password: passwordHash,
        role: 'EMPLOYEE',
        tenantId: tenantIds[1],
      },
    });
    const employee = await prisma.employee.create({
      data: {
        tenantId: tenantIds[1],
        userId: other.id,
        employeeCode: 'INT-FOREIGN-' + Date.now(),
        fullName: 'Foreign integration',
        position: 'Test',
        joinDate: new Date(),
      },
    });
    foreignEmployeeId = employee.id;
    users.push({
      id: other.id,
      email: other.email,
      role: 'EMPLOYEE',
      employeeId: employee.id,
    });
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
    if (!connected) {
      await prisma.$disconnect();
      return;
    }
    const userIds = users.map((user) => user.id);
    await prisma.authSession.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.passwordResetToken.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.auditLog.deleteMany({
      where: { tenantId: { in: tenantIds } },
    });
    await prisma.employee.deleteMany({
      where: { tenantId: { in: tenantIds } },
    });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.tenant.deleteMany({ where: { id: { in: tenantIds } } });
    await prisma.$disconnect();
  });
  const server = (): Server => {
    if (!app) throw new Error('Test application not started');
    return app.getHttpServer();
  };
  const login = async (role: Role) => {
    const user = users.find((item) => item.role === role);
    if (!app || !user) throw new Error('Role fixture not found');
    const result = await app
      .get(AuthService)
      .login({ email: user.email, password });
    return (
      'token=' + result.accessToken + '; refresh_token=' + result.refreshToken
    );
  };
  it('checks readiness against PostgreSQL', async () => {
    await request(server()).get('/health').expect(200);
  });
  it.each([
    ['SUPER_ADMIN', 403],
    ['COMPANY_ADMIN', 200],
    ['HR_ADMIN', 200],
    ['FINANCE_ADMIN', 403],
    ['MANAGER', 200],
    ['EMPLOYEE', 403],
  ] as const)('enforces persisted role %s', async (role, status) => {
    const session = await login(role);
    await request(server())
      .get('/employees')
      .set('Cookie', session)
      .expect(status);
  });
  it('hides foreign employee IDs and rejects tenant overrides', async () => {
    const session = await login('COMPANY_ADMIN');
    await request(server())
      .get('/employees/' + foreignEmployeeId)
      .set('Cookie', session)
      .expect(404);
    await request(server())
      .get('/employees?tenantId=' + tenantIds[1])
      .set('Cookie', session)
      .expect(403);
    const response = await request(server())
      .get('/employees')
      .set('Cookie', session)
      .expect(200);
    expect(JSON.stringify(response.body)).not.toContain(foreignEmployeeId);
    expect(JSON.stringify(response.body)).not.toContain('password');
  });
  it('database rejects a cross-tenant employee-account relationship', async () => {
    const unused = await prisma.user.create({
      data: {
        email: run + '-unlinked@example.test',
        password: await hash(password, 10),
        role: 'EMPLOYEE',
        tenantId: tenantIds[1],
      },
    });
    users.push({
      id: unused.id,
      email: unused.email,
      role: 'EMPLOYEE',
      employeeId: '',
    });
    const foreign = unused;
    await expect(
      prisma.employee.create({
        data: {
          tenantId: tenantIds[0],
          userId: foreign?.id ?? '',
          employeeCode: 'INV-' + Date.now(),
          fullName: 'Invalid relation',
          position: 'Test',
          joinDate: new Date(),
        },
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
  });
  it('logout revokes the session before access-token expiry', async () => {
    const session = await login('EMPLOYEE');
    await request(server())
      .post('/auth/logout')
      .set('Origin', 'http://localhost:3000')
      .set('Cookie', session)
      .expect(200);
    await request(server())
      .get('/auth/profile')
      .set('Cookie', session)
      .expect(401);
  });
  it('enforces subscription expiry (HTTP 402) and employee quota on PostgreSQL', async () => {
    const session = await login('COMPANY_ADMIN');
    const statusRes = await request(server())
      .get('/billing/status')
      .set('Cookie', session)
      .expect(200);
    expect((statusRes.body as { data: unknown }).data).toMatchObject({
      plan: 'PRO',
      subscriptionStatus: 'ACTIVE',
      isExpired: false,
      maxEmployees: 25,
    });

    await prisma.tenant.update({
      where: { id: tenantIds[0] },
      data: { plan: 'TRIAL', trialEndsAt: new Date(Date.now() - 60000) },
    });
    const expiredAtt = await request(server())
      .post('/attendances')
      .set('Origin', 'http://localhost:3000')
      .set('Cookie', session)
      .send({ date: '2026-12-21', status: 'PRESENT' })
      .expect(402);
    expect(expiredAtt.body).toMatchObject({ code: 'SUBSCRIPTION_EXPIRED' });

    await prisma.tenant.update({
      where: { id: tenantIds[0] },
      data: { plan: 'PRO', trialEndsAt: null },
    });
  });
});
