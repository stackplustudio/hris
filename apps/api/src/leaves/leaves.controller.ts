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
import { LeavesService } from './leaves.service';
import { CreateLeaveDto } from './dto/create-leave.dto';
import { UpdateLeaveDto } from './dto/update-leave.dto';
import { LeaveStatusDto } from './dto/leave-status.dto';

@Controller('leaves')
@Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER', 'EMPLOYEE')
export class LeavesController {
  constructor(private readonly leaves: LeavesService) {}
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateLeaveDto) {
    return this.leaves.create(user, body);
  }
  @Get('balance')
  balance(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.leaves.getBalance(user, query);
  }
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.leaves.findAll(user, query);
  }
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateLeaveDto,
  ) {
    return this.leaves.update(user, params.id, body);
  }
  @Patch(':id/status')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER')
  status(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: LeaveStatusDto,
  ) {
    return this.leaves.updateStatus(user, params.id, body.status);
  }
  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param() params: IdParamDto) {
    return this.leaves.remove(user, params.id);
  }
}
