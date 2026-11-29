import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators';
import type { AuthUser } from '../auth/auth-user';
import { ResourceQueryDto } from '../common/query.dto';
import { PayrollService } from './payroll.service';
import { GeneratePayrollDto } from './dto/payroll.dto';

@Controller('payroll')
@Roles('COMPANY_ADMIN', 'HR_ADMIN', 'FINANCE_ADMIN')
export class PayrollController {
  constructor(private readonly payroll: PayrollService) {}
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.payroll.findAll(user, query);
  }
  @Get('my-payslips')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'FINANCE_ADMIN', 'MANAGER', 'EMPLOYEE')
  own(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.payroll.findAll(user, query, true);
  }
  @Post('generate')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN')
  generate(@CurrentUser() user: AuthUser, @Body() body: GeneratePayrollDto) {
    return this.payroll.generateMonthly(user, body);
  }
}
