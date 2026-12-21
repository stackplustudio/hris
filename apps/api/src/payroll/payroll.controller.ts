import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators';
import type { AuthUser } from '../auth/auth-user';
import { IdParamDto } from '../common/query.dto';
import { PayrollService } from './payroll.service';
import {
  DownloadPayslipDto,
  ExportPayrollQueryDto,
  GeneratePayrollDto,
  PayrollQueryDto,
} from './dto/payroll.dto';

@Controller('payroll')
@Roles('COMPANY_ADMIN', 'HR_ADMIN', 'FINANCE_ADMIN')
export class PayrollController {
  constructor(private readonly payroll: PayrollService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: PayrollQueryDto) {
    return this.payroll.findAll(user, query);
  }

  @Get('my-payslips')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'FINANCE_ADMIN', 'MANAGER', 'EMPLOYEE')
  own(@CurrentUser() user: AuthUser, @Query() query: PayrollQueryDto) {
    return this.payroll.findAll(user, query, true);
  }

  @Get('export-bank')
  @Roles('COMPANY_ADMIN', 'FINANCE_ADMIN')
  exportBank(
    @CurrentUser() user: AuthUser,
    @Query() query: ExportPayrollQueryDto,
  ) {
    return this.payroll.exportBank(user, query);
  }

  @Get('statutory-report')
  statutoryReport(
    @CurrentUser() user: AuthUser,
    @Query() query: PayrollQueryDto,
  ) {
    return this.payroll.statutoryReport(user, query);
  }

  @Post('generate')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN')
  generate(@CurrentUser() user: AuthUser, @Body() body: GeneratePayrollDto) {
    return this.payroll.generateMonthly(user, body);
  }

  @Patch(':id/approve')
  @Roles('COMPANY_ADMIN')
  approveCompany(@CurrentUser() user: AuthUser, @Param() params: IdParamDto) {
    return this.payroll.approveCompany(user, params.id);
  }

  @Patch(':id/validate-finance')
  @Roles('COMPANY_ADMIN', 'FINANCE_ADMIN')
  validateFinance(@CurrentUser() user: AuthUser, @Param() params: IdParamDto) {
    return this.payroll.validateFinance(user, params.id);
  }

  @Post(':id/slip-pdf')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'FINANCE_ADMIN', 'MANAGER', 'EMPLOYEE')
  slipPdf(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: DownloadPayslipDto,
  ) {
    return this.payroll.downloadSlipPdf(user, params.id, body?.pin);
  }
}
