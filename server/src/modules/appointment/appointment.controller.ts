
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AppointmentService } from './appointment.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateAppointmentDto, UpdateAppointmentStatusDto } from './dto';

@Controller('appointments')
export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) {}

  // ========== PUBLIC ENDPOINTS (for booking widget) ==========

  // Create appointment (no auth required for customers)
  @Post('tenant/:tenantId')
  create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateAppointmentDto,
  ) {
    return this.appointmentService.create(tenantId, dto);
  }

  // ========== PROTECTED ENDPOINTS (for staff/admin) ==========

  // Get appointments by tenant
  @UseGuards(JwtAuthGuard)
  @Get('tenant/:tenantId')
  findByTenant(
    @Param('tenantId') tenantId: string,
    @Query('staffId') staffId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('status') status?: string,
  ) {
    return this.appointmentService.findByTenant(tenantId, {
      staffId,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      status: status as any,
    });
  }

  // Get own appointments (staff)
  @UseGuards(JwtAuthGuard)
  @Get('me')
  findMyAppointments(
    @Request() req: { user: { id: string } },
    @Query('date') date?: string,
  ) {
    return this.appointmentService.findByStaff(
      req.user.id,
      date ? new Date(date) : undefined,
    );
  }

  // Get single appointment
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findById(@Param('id') id: string) {
    return this.appointmentService.findById(id);
  }

  // Update appointment status
  @UseGuards(JwtAuthGuard)
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateAppointmentStatusDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.appointmentService.updateStatus(id, dto, req.user.id);
  }

  // Cancel appointment
  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  cancel(
    @Param('id') id: string,
    @Body('reason') reason?: string,
    @Request() req?: { user: { id: string } },
  ) {
    return this.appointmentService.cancel(id, reason);
  }
}
