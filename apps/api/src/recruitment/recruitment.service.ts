import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../common/access.service';
import { pageArgs, pageMeta, ResourceQueryDto } from '../common/query.dto';
import type { AuthUser } from '../auth/auth-user';
import type { CreateCandidateDto } from './dto/recruitment.dto';

const CANDIDATE_SELECT = {
  id: true,
  name: true,
  role: true,
  stage: true,
  createdAt: true,
} as const;

@Injectable()
export class RecruitmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}
  async findAll(user: AuthUser, query: ResourceQueryDto) {
    const tenantId = this.access.tenant(user, query.tenantId);
    const where = { tenantId };
    const [data, total] = await Promise.all([
      this.prisma.candidate.findMany({
        where,
        select: CANDIDATE_SELECT,
        ...pageArgs(query),
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.candidate.count({ where }),
    ]);
    return { data, meta: pageMeta(total, query) };
  }
  createCandidate(user: AuthUser, input: CreateCandidateDto) {
    const tenantId = this.access.tenant(user, input.tenantId);
    return this.prisma.candidate.create({
      data: { tenantId, name: input.name, role: input.role },
      select: CANDIDATE_SELECT,
    });
  }
  updateStage(user: AuthUser, id: string, stage: string) {
    const tenantId = this.access.tenant(user);
    return this.prisma.candidate.update({
      where: { id, tenantId },
      data: { stage },
      select: CANDIDATE_SELECT,
    });
  }
}
