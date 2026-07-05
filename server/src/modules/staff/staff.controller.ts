
import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { StaffService } from './staff.service';
import { ScheduleService } from './schedule.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateStaffDto, UpdateStaffDto, UpdateScheduleDto } from './dto';

@Controller('staff')
export class StaffController {
  constructor(
    private readonly staffService: StaffService,
    private readonly scheduleService: ScheduleService,
  ) {}

  // Public: Get staff list by tenant
  @Get('tenant/:tenantId')
  findByTenant(@Param('tenantId') tenantId: string) {
    return this.staffService.findByTenant(tenantId);
  }

  // Public: Get single staff with schedule
  @Get(':id')
  findById(@Param('id') id: string) {
    return this.staffService.findById(id);
  }

  // Protected: Get own profile
  @UseGuards(JwtAuthGuard)
  @Get('me/profile')
  getProfile(@Request() req: { user: { id: string } }) {
    return this.staffService.findById(req.user.id);
  }

  // Protected: Update own profile
  @UseGuards(JwtAuthGuard)
  @Put('me/profile')
  updateProfile(@Request() req: { user: { id: string } }, @Body() dto: UpdateStaffDto) {
    return this.staffService.update(req.user.id, dto);
  }

  // Protected: Get own schedule
  @UseGuards(JwtAuthGuard)
  @Get('me/schedule')
  getMySchedule(@Request() req: { user: { id: string } }) {
    return this.scheduleService.getSchedule(req.user.id);
  }

  // Protected: Update own schedule
  @UseGuards(JwtAuthGuard)
  @Put('me/schedule')
  updateMySchedule(@Request() req: { user: { id: string } }, @Body() dto: UpdateScheduleDto) {
    return this.scheduleService.updateSchedule(req.user.id, dto);
  }
}
