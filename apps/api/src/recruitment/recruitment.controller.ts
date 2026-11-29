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
import { RecruitmentService } from './recruitment.service';
import { CreateCandidateDto, UpdateStageDto } from './dto/recruitment.dto';

@Controller('recruitment')
@Roles('COMPANY_ADMIN', 'HR_ADMIN')
export class RecruitmentController {
  constructor(private readonly recruitment: RecruitmentService) {}
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: ResourceQueryDto) {
    return this.recruitment.findAll(user, query);
  }
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateCandidateDto) {
    return this.recruitment.createCandidate(user, body);
  }
  @Patch(':id/stage')
  stage(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateStageDto,
  ) {
    return this.recruitment.updateStage(user, params.id, body.stage);
  }
}
