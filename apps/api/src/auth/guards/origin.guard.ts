import { ForbiddenException, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return true;
    const origin = request.get('origin');
    const expected = this.config.getOrThrow<string>('FRONTEND_URL');
    const cookies = request.cookies as Record<string, unknown> | undefined;
    if (
      (origin && origin !== expected) ||
      ((cookies?.token || cookies?.refresh_token) && !origin)
    )
      throw new ForbiddenException({
        code: 'INVALID_ORIGIN',
        message: 'Permintaan ditolak. Muat ulang halaman dan coba lagi.',
      });
    return true;
  }
}
