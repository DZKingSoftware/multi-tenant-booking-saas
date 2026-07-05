
import { Controller, Get, Param, Query } from '@nestjs/common';
import { AvailabilityService } from './availability.service';

@Controller('availability')
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  /**
   * Get available slots for a specific staff member
   * 
   * GET /api/availability/staff/:staffId
   * ?serviceId=xxx&date=2024-01-15
   */
  @Get('staff/:staffId')
  getStaffSlots(
    @Param('staffId') staffId: string,
    @Query('tenantId') tenantId: string,
    @Query('serviceId') serviceId: string,
    @Query('date') date: string,
  ) {
    return this.availabilityService.getAvailableSlots(
      tenantId,
      staffId,
      serviceId,
      new Date(date),
    );
  }

  /**
   * Get available slots for any available staff
   * 
   * GET /api/availability/any
   * ?tenantId=xxx&serviceId=xxx&date=2024-01-15
   */
  @Get('any')
  getAnyStaffSlots(
    @Query('tenantId') tenantId: string,
    @Query('serviceId') serviceId: string,
    @Query('date') date: string,
  ) {
    return this.availabilityService.getAvailableSlotsAnyStaff(
      tenantId,
      serviceId,
      new Date(date),
    );
  }

  /**
   * Get all staff availability for a tenant on a date
   */
  @Get('tenant/:tenantId')
  getTenantAvailability(
    @Param('tenantId') tenantId: string,
    @Query('date') date: string,
  ) {
    return this.availabilityService.getStaffAvailability(
      tenantId,
      new Date(date),
    );
  }
}
