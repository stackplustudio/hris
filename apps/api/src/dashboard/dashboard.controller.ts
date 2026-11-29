import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators';
import type { AuthUser } from '../auth/auth-user';
import { ResourceQueryDto } from '../common/query.dto';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}
  @Get('summary')
  summary(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.dashboard.getDashboardStats(user, query.tenantId);
  }
}
