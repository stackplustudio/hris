import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@cahyodev/database';
import * as bcrypt from 'bcryptjs';
import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import { EmailService } from '../common/email.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from './auth-user';
import type {
  ActivateEmailDto,
  ChangePasswordDto,
  IssueResetDto,
  LoginDto,
  RegisterTenantDto,
  ResetPasswordDto,
} from './dto/auth.dto';

export const AUTH_USER_SELECT = {
  id: true,
  email: true,
  password: true,
  role: true,
  tenantId: true,
  status: true,
  deletedAt: true,
  mustChangePassword: true,
  tenant: { select: { id: true, name: true, isActive: true, deletedAt: true } },
  employee: { select: { id: true, fullName: true, deletedAt: true } },
} satisfies Prisma.UserSelect;
type LoginUser = Prisma.UserGetPayload<{ select: typeof AUTH_USER_SELECT }>;
type RefreshClaims = {
  sub: string;
  sid: string;
  tenantId: string | null;
  kind: string;
  jti: string;
};
export const tokenHash = (token: string) =>
  createHash('sha256').update(token).digest('hex');

// Unknown accounts still incur one bcrypt comparison to limit email enumeration.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  randomBytes(32).toString('hex'),
  10,
);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    @Optional() private readonly email?: EmailService,
  ) {}

  private assertActive(user: LoginUser | null): asserts user is LoginUser {
    if (
      !user ||
      !user.status ||
      user.deletedAt ||
      (user.role !== 'SUPER_ADMIN' &&
        (!user.tenant?.isActive || user.tenant.deletedAt))
    )
      throw new UnauthorizedException('Email atau password salah.');
  }

  private tokens(user: LoginUser, sessionId: string) {
    const payload = { sub: user.id, sid: sessionId, tenantId: user.tenantId };
    const options = {
      issuer: 'stackplus-hris',
      audience: 'stackplus-web',
      algorithm: 'HS256' as const,
    };
    return {
      accessToken: this.jwt.sign(
        { ...payload, kind: 'access' },
        {
          ...options,
          secret: this.config.getOrThrow<string>('JWT_SECRET'),
          expiresIn: this.config.getOrThrow<number>('ACCESS_TOKEN_SECONDS'),
        },
      ),
      refreshToken: this.jwt.sign(
        { ...payload, kind: 'refresh', jti: randomBytes(32).toString('hex') },
        {
          ...options,
          secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
          expiresIn: this.config.getOrThrow<number>('REFRESH_TOKEN_SECONDS'),
        },
      ),
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    };
  }

  async login(input: LoginDto) {
    const user = await this.prisma.user.findFirst({
      where: { email: input.email, deletedAt: null },
      select: AUTH_USER_SELECT,
    });
    const passwordMatches = await bcrypt.compare(
      input.password,
      user?.password ?? DUMMY_PASSWORD_HASH,
    );
    this.assertActive(user);
    if (!passwordMatches)
      throw new UnauthorizedException('Email atau password salah.');
    const sessionId = randomUUID();
    const result = this.tokens(user, sessionId);
    await this.prisma.authSession.create({
      data: {
        id: sessionId,
        userId: user.id,
        refreshTokenHash: tokenHash(result.refreshToken),
        expiresAt: new Date(
          Date.now() +
            this.config.getOrThrow<number>('REFRESH_TOKEN_SECONDS') * 1000,
        ),
      },
      select: { id: true },
    });
    return result;
  }

  private verifyRefresh(token?: string): RefreshClaims {
    if (!token)
      throw new UnauthorizedException(
        'Sesi telah berakhir. Silakan masuk kembali.',
      );
    try {
      const claims = this.jwt.verify<RefreshClaims>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        issuer: 'stackplus-hris',
        audience: 'stackplus-web',
        algorithms: ['HS256'],
      });
      if (
        claims.kind !== 'refresh' ||
        typeof claims.sub !== 'string' ||
        typeof claims.sid !== 'string' ||
        typeof claims.jti !== 'string'
      )
        throw new UnauthorizedException();
      return claims;
    } catch {
      throw new UnauthorizedException(
        'Sesi telah berakhir. Silakan masuk kembali.',
      );
    }
  }

  async refresh(refreshToken?: string) {
    const claims = this.verifyRefresh(refreshToken);
    const session = await this.prisma.authSession.findFirst({
      where: {
        id: claims.sid,
        userId: claims.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        refreshTokenHash: true,
        user: { select: AUTH_USER_SELECT },
      },
    });
    this.assertActive(session?.user ?? null);
    if (!session || claims.tenantId !== session.user.tenantId)
      throw new UnauthorizedException();
    const hash = tokenHash(refreshToken ?? '');
    const stored = Buffer.from(session.refreshTokenHash, 'hex');
    if (
      stored.length !== 32 ||
      !timingSafeEqual(stored, Buffer.from(hash, 'hex'))
    ) {
      await this.prisma.authSession.updateMany({
        where: { id: session.id, userId: claims.sub, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException(
        'Sesi tidak valid. Silakan masuk kembali.',
      );
    }
    const result = this.tokens(session.user, session.id);
    const rotated = await this.prisma.authSession.updateMany({
      where: {
        id: session.id,
        userId: claims.sub,
        refreshTokenHash: hash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { refreshTokenHash: tokenHash(result.refreshToken) },
    });
    if (rotated.count !== 1)
      throw new UnauthorizedException(
        'Sesi telah diperbarui. Silakan masuk kembali.',
      );
    return result;
  }

  async logout(refreshToken?: string, accessToken?: string): Promise<void> {
    let claims: { sub: string; sid: string };
    try {
      claims = this.verifyRefresh(refreshToken);
    } catch {
      if (!accessToken) return;
      try {
        const proof = this.jwt.verify<{
          sub: string;
          sid: string;
          kind: string;
        }>(accessToken, {
          secret: this.config.getOrThrow<string>('JWT_SECRET'),
          issuer: 'stackplus-hris',
          audience: 'stackplus-web',
          algorithms: ['HS256'],
        });
        if (
          proof.kind !== 'access' ||
          typeof proof.sub !== 'string' ||
          typeof proof.sid !== 'string'
        )
          return;
        claims = proof;
      } catch {
        return;
      }
    }
    await this.prisma.authSession.updateMany({
      where: { id: claims.sid, userId: claims.sub, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async registerTenant(input: RegisterTenantDto) {
    const password = await bcrypt.hash(input.adminPassword, 10);
    const activationToken = randomBytes(32).toString('hex');
    const created = await this.prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name: input.companyName,
          subdomain: input.subdomain,
          plan: 'TRIAL',
          legacyPlan: 'TRIAL',
          maxEmployees: 25,
          trialEndsAt: new Date(Date.now() + 14 * 86400000),
        },
        select: { id: true, subdomain: true },
      });
      const user = await tx.user.create({
        data: {
          email: input.adminEmail,
          password,
          role: 'COMPANY_ADMIN',
          tenantId: tenant.id,
        },
        select: { id: true },
      });
      await tx.employee.create({
        data: {
          employeeCode: `ADM-${randomBytes(3).toString('hex').toUpperCase()}`,
          fullName: input.companyName + ' Admin',
          position: 'Company Admin',
          tenantId: tenant.id,
          userId: user.id,
          joinDate: new Date(),
          employmentStatus: 'ACTIVE',
        },
        select: { id: true },
      });
      if (tx.emailActivationToken) {
        await tx.emailActivationToken.create({
          data: {
            userId: user.id,
            tokenHash: tokenHash(activationToken),
            expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
          },
          select: { id: true },
        });
      }
      return {
        tenantId: tenant.id,
        subdomain: tenant.subdomain,
      };
    });
    const mailResult = this.email
      ? await this.email.sendActivationEmail({
          to: input.adminEmail,
          companyName: input.companyName,
          activationToken,
        })
      : { sent: false };
    return {
      message: 'Akun perusahaan berhasil dibuat. Silakan masuk.',
      tenantId: created.tenantId,
      subdomain: created.subdomain,
      activationEmailSent: mailResult.sent,
    };
  }

  async activateEmail(input: ActivateEmailDto) {
    const record = await this.prisma.emailActivationToken.findFirst({
      where: {
        tokenHash: tokenHash(input.token),
        consumedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: true, deletedAt: null },
      },
      select: { id: true, userId: true },
    });
    if (!record) {
      throw new UnauthorizedException(
        'Tautan aktivasi tidak valid atau sudah kedaluwarsa.',
      );
    }
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.emailActivationToken.updateMany({
        where: { id: record.id, consumedAt: null, expiresAt: { gt: now } },
        data: { consumedAt: now },
      });
      if (consumed.count !== 1) {
        throw new UnauthorizedException('Tautan aktivasi sudah digunakan.');
      }
      await tx.user.update({
        where: { id: record.userId },
        data: { emailVerifiedAt: now },
        select: { id: true },
      });
    });
    return { message: 'Email berhasil diverifikasi.' };
  }

  async profile(actor: AuthUser) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: actor.userId,
        tenantId: actor.tenantId,
        deletedAt: null,
        status: true,
      },
      select: {
        id: true,
        email: true,
        role: true,
        mustChangePassword: true,
        employee: { select: { id: true, fullName: true, deletedAt: true } },
        tenant: { select: { id: true, name: true } },
      },
    });
    if (!user) throw new UnauthorizedException();
    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
      employee:
        user.employee && !user.employee.deletedAt
          ? { id: user.employee.id, fullName: user.employee.fullName }
          : null,
      tenant: user.tenant,
    };
  }

  async issueReset(actor: AuthUser, input: IssueResetDto) {
    if (actor.role !== 'COMPANY_ADMIN' || !actor.tenantId)
      throw new ForbiddenException();
    const issuer = await this.prisma.user.findFirst({
      where: {
        id: actor.userId,
        tenantId: actor.tenantId,
        status: true,
        deletedAt: null,
      },
      select: { password: true },
    });
    if (
      !issuer ||
      !(await bcrypt.compare(input.currentPassword, issuer.password))
    )
      throw new UnauthorizedException('Password konfirmasi tidak sesuai.');
    const target = await this.prisma.user.findFirst({
      where: {
        id: input.userId,
        tenantId: actor.tenantId,
        deletedAt: null,
        status: true,
        role: { not: 'SUPER_ADMIN' },
      },
      select: { id: true },
    });
    if (!target) throw new NotFoundException('Akun tidak ditemukan.');
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 900000);
    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId: target.id, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      await tx.passwordResetToken.create({
        data: { userId: target.id, tokenHash: tokenHash(token), expiresAt },
        select: { id: true },
      });
      await tx.auditLog.create({
        data: {
          tenantId: actor.tenantId as string,
          actorId: actor.userId,
          action: 'ISSUE_PASSWORD_RESET',
          entity: target.id,
        },
        select: { id: true },
      });
    });
    return { token, expiresAt };
  }

  async resetPassword(input: ResetPasswordDto) {
    const record = await this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash: tokenHash(input.token),
        consumedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: true, deletedAt: null },
      },
      select: { id: true, userId: true },
    });
    if (!record)
      throw new UnauthorizedException(
        'Kode pemulihan tidak valid atau sudah kedaluwarsa.',
      );
    const password = await bcrypt.hash(input.newPassword, 10);
    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.passwordResetToken.updateMany({
        where: {
          id: record.id,
          consumedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { consumedAt: new Date() },
      });
      if (consumed.count !== 1)
        throw new UnauthorizedException('Kode pemulihan sudah digunakan.');
      await tx.user.update({
        where: { id: record.userId, status: true, deletedAt: null },
        data: { password, mustChangePassword: false },
        select: { id: true },
      });
      await tx.authSession.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
    return { message: 'Password berhasil diperbarui. Silakan masuk kembali.' };
  }

  async changePassword(actor: AuthUser, input: ChangePasswordDto) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: actor.userId,
        tenantId: actor.tenantId,
        status: true,
        deletedAt: null,
      },
      select: { password: true },
    });
    if (!user || !(await bcrypt.compare(input.currentPassword, user.password)))
      throw new UnauthorizedException('Password saat ini tidak sesuai.');
    if (input.currentPassword === input.newPassword)
      throw new ForbiddenException('Gunakan password yang berbeda.');
    const password = await bcrypt.hash(input.newPassword, 10);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: {
          id: actor.userId,
          tenantId: actor.tenantId,
          status: true,
          deletedAt: null,
        },
        data: { password, mustChangePassword: false },
        select: { id: true },
      });
      await tx.authSession.updateMany({
        where: { userId: actor.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
    return { message: 'Password berhasil diperbarui. Silakan masuk kembali.' };
  }
}
