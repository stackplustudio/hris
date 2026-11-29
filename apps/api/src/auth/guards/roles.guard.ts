import { ForbiddenException, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@cahyodev/database';
import type { AuthUser } from '../auth-user';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('public', targets))
      return true;
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', targets);
    const { user } = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    if (!user || (roles && !roles.includes(user.role)))
      throw new ForbiddenException({
        code: 'ACCESS_DENIED',
        message: 'Anda tidak memiliki izin untuk tindakan ini.',
      });
    return true;
  }
}
