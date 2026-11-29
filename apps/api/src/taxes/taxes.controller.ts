import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators';
import type { AuthUser } from '../auth/auth-user';
import { ResourceQueryDto } from '../common/query.dto';
import { TaxesService } from './taxes.service';
import { TaxConfigDto } from './dto/tax-config.dto';

@Controller('taxes')
@Roles('COMPANY_ADMIN', 'HR_ADMIN', 'FINANCE_ADMIN')
export class TaxesController {
  constructor(private readonly taxes: TaxesService) {}
  @Get('config')
  config(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.taxes.getConfig(user, query.tenantId);
  }
  @Put('config')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN')
  update(@CurrentUser() user: AuthUser, @Body() body: TaxConfigDto) {
    return this.taxes.updateConfig(user, body);
  }
}
