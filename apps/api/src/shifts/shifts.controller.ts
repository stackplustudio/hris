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
  AssignShiftDto,
  CreateShiftDto,
  CreateShiftSwapDto,
  DecideShiftSwapDto,
} from './dto/shift.dto';
import { ShiftsService } from './shifts.service';

@Controller('shifts')
@Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER', 'EMPLOYEE')
export class ShiftsController {
  constructor(private readonly shifts: ShiftsService) {}

  @Post()
  @Roles('COMPANY_ADMIN', 'HR_ADMIN')
  createShift(@CurrentUser() user: AuthUser, @Body() body: CreateShiftDto) {
    return this.shifts.createShift(user, body);
  }

  @Get()
  listShifts(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.shifts.listShifts(user, query);
  }

  @Post('assignments')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN')
  assignShift(@CurrentUser() user: AuthUser, @Body() body: AssignShiftDto) {
    return this.shifts.assignShift(user, body);
  }

  @Get('assignments')
  listAssignments(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.shifts.listAssignments(user, query);
  }

  @Post('swaps')
  createSwap(@CurrentUser() user: AuthUser, @Body() body: CreateShiftSwapDto) {
    return this.shifts.createSwap(user, body);
  }

  @Get('swaps')
  listSwaps(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.shifts.listSwaps(user, query);
  }

  @Patch('swaps/:id/respond')
  respondSwap(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: DecideShiftSwapDto,
  ) {
    return this.shifts.respondSwap(user, params.id, body);
  }

  @Patch('swaps/:id/approve')
  @Roles('COMPANY_ADMIN', 'HR_ADMIN', 'MANAGER')
  approveSwap(
    @CurrentUser() user: AuthUser,
    @Param() params: IdParamDto,
    @Body() body: DecideShiftSwapDto,
  ) {
    return this.shifts.approveSwap(user, params.id, body);
  }
}
