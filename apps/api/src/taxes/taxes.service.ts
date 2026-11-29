import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../common/access.service';
import type { AuthUser } from '../auth/auth-user';
import type { TaxConfigDto } from './dto/tax-config.dto';

const TAX_SELECT = {
  id: true,
  bpjsKesehatan: true,
  bpjsKetenagakerjaan: true,
  ptkpDasar: true,
  ptkpDasarRupiah: true,
} as const;

@Injectable()
export class TaxesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}
  async getConfig(user: AuthUser, requestedTenant?: string) {
    const tenantId = this.access.tenant(user, requestedTenant);
    const config = await this.prisma.taxBpjsConfig.upsert({
      where: { tenantId },
      create: { tenantId, ptkpDasarRupiah: BigInt(54000000) },
      update: {},
      select: TAX_SELECT,
    });
    return {
      ...config,
      ptkpDasar: config.ptkpDasarRupiah?.toString() ?? config.ptkpDasar,
    };
  }
  async updateConfig(user: AuthUser, input: TaxConfigDto) {
    const tenantId = this.access.tenant(user, input.tenantId);
    const data = {
      bpjsKesehatan: input.bpjsKesehatan,
      bpjsKetenagakerjaan: input.bpjsKetenagakerjaan,
      ptkpDasarRupiah: BigInt(input.ptkpDasar),
    };
    const config = await this.prisma.taxBpjsConfig.upsert({
      where: { tenantId },
      create: { tenantId, ...data },
      update: data,
      select: TAX_SELECT,
    });
    return {
      ...config,
      ptkpDasar: config.ptkpDasarRupiah?.toString() ?? config.ptkpDasar,
    };
  }
}
