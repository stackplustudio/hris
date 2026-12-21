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
import { IdParamDto, ResourceQueryDto } from '../common/query.dto';
import { CreateOvertimeDto, DecideOvertimeDto } from './dto/overtime.dto';
import { OvertimeService } from './overtime.service';

@Controller('overtime')
@Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER', 'EMPLOYEE')
export class OvertimeController {
  constructor(private readonly overtime: OvertimeService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateOvertimeDto) {
    return this.overtime.create(user, body);
  }

  @Get()
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'FINANCE_ADMIN', 'MANAGER', 'EMPLOYEE')
  findAll(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.overtime.findAll(user, query);
  }

  @Patch(':id/approve')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER')
  decide(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: DecideOvertimeDto,
  ) {
    return this.overtime.decide(user, params.id, body);
  }
}
