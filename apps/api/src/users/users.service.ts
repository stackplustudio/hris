import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../common/access.service';
import { pageArgs, pageMeta, ResourceQueryDto } from '../common/query.dto';
import type { AuthUser } from '../auth/auth-user';
import { ASSIGNABLE_ROLES, ChangeRoleDto } from './dto/change-role.dto';

const USER_SELECT = {
  id: true,
  email: true,
  role: true,
  status: true,
  createdAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}
  async findAll(user: AuthUser, query: ResourceQueryDto) {
    const tenantId = this.access.tenant(user, query.tenantId);
    const where = { tenantId, deletedAt: null };
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: USER_SELECT,
        ...pageArgs(query),
        orderBy: { id: 'asc' },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }
  async findOne(user: AuthUser, id: string) {
    this.access.assertSelfOrAdmin(user, id);
    const account = await this.prisma.user.findFirst({
      where: { id, tenantId: user.tenantId, deletedAt: null },
      select: USER_SELECT,
    });
    if (!account) throw new NotFoundException('Akun tidak ditemukan.');
    return account;
  }

  async changeRole(user: AuthUser, id: string, input: ChangeRoleDto) {
    const tenantId = this.access.tenant(user);
    if (
      user.role !== 'COMPANY_ADMIN' ||
      id === user.userId ||
      !ASSIGNABLE_ROLES.some((role) => role === input.role)
    )
      throw new ForbiddenException('Perubahan peran tidak diizinkan.');
    return this.prisma.$transaction(
      async (tx) => {
        const target = await tx.user.findFirst({
          where: {
            id,
            tenantId,
            deletedAt: null,
            role: { in: [...ASSIGNABLE_ROLES] },
          },
          select: { id: true, role: true },
        });
        if (!target) throw new NotFoundException('Akun tidak ditemukan.');
        const updated = await tx.user.update({
          where: { id, tenantId, deletedAt: null, role: target.role },
          data: { role: input.role },
          select: USER_SELECT,
        });
        await tx.authSession.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        await tx.auditLog.create({
          data: {
            tenantId,
            actorId: user.userId,
            action: 'CHANGE_ROLE_' + input.role,
            entity: id,
          },
          select: { id: true },
        });
        return updated;
      },
      { isolationLevel: 'Serializable' },
    );
  }
}
