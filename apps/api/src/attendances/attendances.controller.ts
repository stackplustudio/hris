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
import { AttendancesService } from './attendances.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';

@Controller('attendances')
@Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER', 'EMPLOYEE')
export class AttendancesController {
  constructor(private readonly attendances: AttendancesService) {}
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateAttendanceDto) {
    return this.attendances.create(user, body);
  }
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.attendances.findAll(user, query);
  }
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateAttendanceDto,
  ) {
    return this.attendances.update(user, params.id, body);
  }
  @Delete(':id')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN')
  remove(@CurrentUser() user: AuthUser, @Param() params: IdParamDto) {
    return this.attendances.remove(user, params.id);
  }
}
