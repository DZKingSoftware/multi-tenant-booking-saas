
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StaffService } from '../staff/staff.service';
import { ScheduleService } from '../staff/schedule.service';

interface TimeSlot {
  start: string;  // "09:00"
  end: string;    // "09:30"
  startDateTime: Date;
  endDateTime: Date;
}

interface AvailableSlot {
  time: string;
  dateTime: Date;
}

@Injectable()
export class AvailabilityService {
  constructor(
    private prisma: PrismaService,
    private staffService: StaffService,
    private scheduleService: ScheduleService,
  ) {}

  /**
   * Get available time slots for a staff member on a specific date
   * 
   * Algorithm:
   * 1. Get staff work schedule for the day
   * 2. Get staff breaks for the day
   * 3. Get existing appointments for the day
   * 4. Get tenant booking buffer settings
   * 5. Generate all possible slots based on service duration
   * 6. Filter out slots that:
   *    - Fall outside work hours
   *    - Overlap with breaks
   *    - Overlap with existing appointments
   *    - Are within buffer time
   *    - Are in the past
   */
  async getAvailableSlots(
    tenantId: string,
    staffId: string,
    serviceId: string,
    date: Date,
  ): Promise<AvailableSlot[]> {
    // Validate inputs
    const staff = await this.prisma.staff.findFirst({
      where: { id: staffId, tenantId, isActive: true },
    });

    if (!staff) {
      throw new BadRequestException('Xodim topilmadi');
    }

    const service = await this.prisma.service.findFirst({
      where: { id: serviceId, tenantId, isActive: true },
    });

    if (!service) {
      throw new BadRequestException('Xizmat topilmadi');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      throw new BadRequestException('Tenant topilmadi');
    }

    const dayOfWeek = date.getDay();
    const dateStr = date.toISOString().split('T')[0];

    // 1. Get work schedule for this day
    const workSchedule = await this.prisma.workSchedule.findFirst({
      where: { staffId, dayOfWeek, isActive: true },
    });

    if (!workSchedule) {
      return []; // Staff doesn't work on this day
    }

    // 2. Get breaks for this day
    const breaks = await this.prisma.break.findMany({
      where: { staffId, dayOfWeek, isActive: true },
    });

    // 3. Get existing appointments for this day
    const dayStart = new Date(dateStr);
    const dayEnd = new Date(dateStr);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const existingAppointments = await this.prisma.appointment.findMany({
      where: {
        staffId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        startTime: { gte: dayStart, lt: dayEnd },
      },
      select: { startTime: true, endTime: true },
    });

    // 4. Generate all possible time slots
    const serviceDuration = service.durationMinutes;
    const bufferMins = tenant.bookingBufferMins || 15;

    const slots = this.generateTimeSlots(
      workSchedule.startTime,
      workSchedule.endTime,
      serviceDuration,
      date,
    );

    // 5. Filter slots
    const availableSlots = slots.filter((slot) => {
      const slotStart = slot.startDateTime;
      const slotEnd = slot.endDateTime;
      const now = new Date();

      // Skip past slots
      if (slotEnd <= now) {
        return false;
      }

      // Skip slots too close to now (minimum 1 hour advance booking)
      const minBookingTime = new Date(now.getTime() + 60 * 60 * 1000);
      if (slotStart < minBookingTime) {
        return false;
      }

      // Check if slot overlaps with breaks
      const overlapsWithBreak = breaks.some((b) => {
        const breakStart = new Date(`${dateStr}T${b.startTime}`);
        const breakEnd = new Date(`${dateStr}T${b.endTime}`);
        return slotStart < breakEnd && slotEnd > breakStart;
      });

      if (overlapsWithBreak) {
        return false;
      }

      // Check if slot overlaps with existing appointments (including buffer)
      const overlapsWithAppointment = existingAppointments.some((apt) => {
        const aptStart = new Date(apt.startTime);
        const aptEnd = new Date(apt.endTime);

        // Add buffer to existing appointments
        const bufferedAptStart = new Date(aptStart.getTime() - bufferMins * 60 * 1000);
        const bufferedAptEnd = new Date(aptEnd.getTime() + bufferMins * 60 * 1000);

        return slotStart < bufferedAptEnd && slotEnd > bufferedAptStart;
      });

      if (overlapsWithAppointment) {
        return false;
      }

      return true;
    });

    return availableSlots.map((slot) => ({
      time: slot.start,
      dateTime: slot.startDateTime,
    }));
  }

  /**
   * Get available slots for multiple staff members
   * (for "Any Available" option)
   */
  async getAvailableSlotsAnyStaff(
    tenantId: string,
    serviceId: string,
    date: Date,
  ): Promise<Map<string, AvailableSlot[]>> {
    const staff = await this.staffService.findByTenant(tenantId);
    const results = new Map<string, AvailableSlot[]>();

    for (const s of staff) {
      const slots = await this.getAvailableSlots(tenantId, s.id, serviceId, date);
      if (slots.length > 0) {
        results.set(s.id, slots);
      }
    }

    return results;
  }

  /**
   * Get all staff with their availability for a date
   */
  async getStaffAvailability(tenantId: string, date: Date) {
    const staff = await this.staffService.findByTenant(tenantId);
    const dateStr = date.toISOString().split('T')[0];

    const availability = await Promise.all(
      staff.map(async (s) => {
        const slots = await this.getAvailableSlots(tenantId, s.id, '', date);

        // Get service IDs this staff can perform
        const staffServices = await this.prisma.staffService.findMany({
          where: { staffId: s.id },
          include: { service: true },
        });

        return {
          id: s.id,
          name: s.name,
          avatarUrl: s.avatarUrl,
          services: staffServices.map((ss) => ({
            id: ss.service.id,
            name: ss.service.name,
            duration: ss.durationOverride || ss.service.durationMinutes,
          })),
          availableSlots: slots,
          isWorking: slots.length > 0,
        };
      }),
    );

    return availability;
  }

  /**
   * Generate time slots between start and end time
   */
  private generateTimeSlots(
    startTime: string,
    endTime: string,
    durationMinutes: number,
    date: Date,
  ): TimeSlot[] {
    const slots: TimeSlot[] = [];
    const dateStr = date.toISOString().split('T')[0];

    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    let currentTime = new Date(`${dateStr}T${startTime}`);
    const endDateTime = new Date(`${dateStr}T${endTime}`);

    while (currentTime < endDateTime) {
      const slotEnd = new Date(currentTime.getTime() + durationMinutes * 60 * 1000);

      // Don't create slot if it extends past work hours
      if (slotEnd <= endDateTime) {
        slots.push({
          start: currentTime.toTimeString().slice(0, 5),
          end: slotEnd.toTimeString().slice(0, 5),
          startDateTime: new Date(currentTime),
          endDateTime: slotEnd,
        });
      }

      // Move to next slot (30-minute intervals)
      currentTime = new Date(currentTime.getTime() + 30 * 60 * 1000);
    }

    return slots;
  }
}
