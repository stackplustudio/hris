import { ForbiddenException, Injectable } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import type { AuthUser } from './auth-user';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (
      this.reflector.getAllAndOverride<boolean>('public', [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;
    const allowed = await super.canActivate(context);
    const request = context
      .switchToHttp()
      .getRequest<Request & { user: AuthUser }>();
    if (
      request.user.mustChangePassword &&
      !['/auth/profile', '/auth/password', '/auth/logout'].includes(
        request.path,
      )
    ) {
      throw new ForbiddenException({
        code: 'PASSWORD_CHANGE_REQUIRED',
        message: 'Perbarui password sementara Anda terlebih dahulu.',
      });
    }
    return Boolean(allowed);
  }
}
