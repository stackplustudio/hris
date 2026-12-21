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
import { IdParamDto, PageQueryDto } from '../common/query.dto';
import {
  CreateOfficeLocationDto,
  UpdateOfficeLocationDto,
} from './dto/office-location.dto';
import { OfficeLocationsService } from './office-locations.service';

@Controller('office-locations')
@Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER', 'EMPLOYEE')
export class OfficeLocationsController {
  constructor(private readonly locations: OfficeLocationsService) {}

  @Post()
  @Roles('COMPANY_ADMIN', 'HR_ADMIN')
  create(@CurrentUser() user: AuthUser, @Body() body: CreateOfficeLocationDto) {
    return this.locations.create(user, body);
  }

  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.locations.findAll(user, query);
  }

  @Patch(':id')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN')
  update(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateOfficeLocationDto,
  ) {
    return this.locations.update(user, params.id, body);
  }
}
