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
import { PerformanceService } from './performance.service';
import { CreateGoalDto, UpdateScoreDto } from './dto/performance.dto';

@Controller('performance')
@Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER')
export class PerformanceController {
  constructor(private readonly performance: PerformanceService) {}
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.performance.findAll(user, query);
  }
  @Get('my-goals')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER', 'EMPLOYEE')
  own(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.performance.findAll(user, query, true);
  }
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateGoalDto) {
    return this.performance.createGoal(user, body);
  }
  @Patch(':id/score')
  score(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateScoreDto,
  ) {
    return this.performance.updateScore(user, params.id, body.score);
  }
}
