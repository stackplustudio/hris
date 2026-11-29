import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import type { AuthUser } from './auth-user';
import { PrismaService } from '../prisma/prisma.service';

export function cookieAccessToken(request: Request): string | null {
  const cookies = request.cookies as Record<string, unknown> | undefined;
  return typeof cookies?.token === 'string' ? cookies.token : null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        cookieAccessToken,
      ]),
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      issuer: 'stackplus-hris',
      audience: 'stackplus-web',
      algorithms: ['HS256'],
      ignoreExpiration: false,
    });
  }
  async validate(payload: {
    sub?: unknown;
    sid?: unknown;
    kind?: unknown;
    tenantId?: unknown;
  }): Promise<AuthUser> {
    if (
      payload.kind !== 'access' ||
      typeof payload.sub !== 'string' ||
      typeof payload.sid !== 'string'
    )
      throw new UnauthorizedException();
    const session = await this.prisma.authSession.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        user: {
          select: {
            id: true,
            tenantId: true,
            role: true,
            status: true,
            deletedAt: true,
            mustChangePassword: true,
            tenant: { select: { isActive: true, deletedAt: true } },
            employee: { select: { id: true, deletedAt: true } },
          },
        },
      },
    });
    const user = session?.user;
    if (
      !session ||
      !user ||
      !user.status ||
      user.deletedAt ||
      payload.tenantId !== user.tenantId ||
      (user.role !== 'SUPER_ADMIN' &&
        (!user.tenant?.isActive || user.tenant.deletedAt))
    )
      throw new UnauthorizedException();
    return {
      userId: user.id,
      tenantId: user.tenantId,
      role: user.role,
      sessionId: session.id,
      employeeId: user.employee?.deletedAt ? null : (user.employee?.id ?? null),
      mustChangePassword: user.mustChangePassword,
    };
  }
}
