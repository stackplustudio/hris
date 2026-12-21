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
import { Roles } from '../auth/decorators';
import { IdParamDto, PageQueryDto } from '../common/query.dto';
import { TenantsService } from './tenants.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';

@Controller('tenants')
@Roles('SUPER_ADMIN')
export class TenantsController {
  constructor(private readonly tenants: TenantsService) {}
  @Post()
  create(@Body() body: CreateTenantDto) {
    return this.tenants.create(body);
  }
  @Get()
  findAll(@Query() query: PageQueryDto) {
    return this.tenants.findAll(query);
  }
  @Get('metrics')
  metrics() {
    return this.tenants.getMetrics();
  }
  @Get(':id')
  findOne(@Param() params: IdParamDto) {
    return this.tenants.findOne(params.id);
  }
  @Patch(':id')
  update(@Param() params: IdParamDto, @Body() body: UpdateTenantDto) {
    return this.tenants.update(params.id, body);
  }
  @Delete(':id')
  remove(@Param() params: IdParamDto) {
    return this.tenants.remove(params.id);
  }
}
