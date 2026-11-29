import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators';
import type { AuthUser } from '../auth/auth-user';
import { IdParamDto, ResourceQueryDto } from '../common/query.dto';
import { EmployeesService } from './employees.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { BulkEmployeesDto } from './dto/bulk-employees.dto';

@Controller('employees')
@Roles('COMPANY_ADMIN', 'HR_ADMIN')
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateEmployeeDto) {
    return this.employees.create(user, body);
  }
  @Post('bulk')
  bulk(@CurrentUser() user: AuthUser, @Body() body: BulkEmployeesDto) {
    return this.employees.createBulk(user, body.tenantId, body.employees);
  }
  @Get()
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER')
  findAll(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.employees.findAll(user, query);
  }
  @Get(':id')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER')
  findOne(@CurrentUser() user: AuthUser, @Param() params: IdParamDto) {
    return this.employees.findOne(user, params.id);
  }
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateEmployeeDto,
  ) {
    return this.employees.update(user, params.id, body);
  }
  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param() params: IdParamDto) {
    return this.employees.remove(user, params.id);
  }
}
