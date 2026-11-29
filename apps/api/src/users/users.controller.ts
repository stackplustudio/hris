import { ChangeRoleDto } from './dto/change-role.dto';
import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators';
import type { AuthUser } from '../auth/auth-user';
import { IdParamDto, ResourceQueryDto } from '../common/query.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get()
  @Roles('COMPANY_ADMIN', 'HR_ADMIN')
  findAll(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.users.findAll(user, query);
  }
  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param() params: IdParamDto) {
    return this.users.findOne(user, params.id);
  }

  @Patch(':id/role')
  @Roles('COMPANY_ADMIN')
  changeRole(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() input: ChangeRoleDto,
  ) {
    return this.users.changeRole(user, params.id, input);
  }
}
