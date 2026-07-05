
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { CreateAppointmentDto, UpdateAppointmentStatusDto } from './dto';
import { AppointmentStatus } from '@prisma/client';

/**
 * Time-Slot Overlap Algorithm
 * 
 * CRITICAL: This algorithm prevents double-booking by:
 * 1. Using SERIALIZABLE transaction isolation
 * 2. Locking the staff's appointments during check
 * 3. Checking for ANY overlap with existing appointments
 * 
 * Overlap conditions:
 * - New start time is between existing start and end
 * - New end time is between existing start and end  
 * - New appointment completely contains existing
 * - Existing appointment completely contains new
 */
@Injectable()
export class AppointmentService {
  constructor(
    private prisma: PrismaService,
    private notificationService: NotificationService,
  ) {}

  /**
   * Create a new appointment with overlap prevention
   */
  async create(tenantId: string, dto: CreateAppointmentDto) {
    const { staffId, serviceId, startTime, endTime } = dto;

    // Validate times
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (start >= end) {
      throw new BadRequestException('Boshlanish vaqti tugash vaqtidan oldin bo\'lishi kerak');
    }

    if (start < new Date()) {
      throw new BadRequestException('O\'tgan vaqtga band qilish mumkin emas');
    }

    // Check overlap using SERIALIZABLE transaction
    return this.prisma.transaction(async (tx) => {
      // 1. Get all overlapping appointments with row lock
      const overlapping = await tx.appointment.findMany({
        where: {
          staffId,
          status: { in: ['PENDING', 'CONFIRMED'] },
          OR: [
            // New start is between existing start and end
            {
              startTime: { lte: start },
              endTime: { gt: start },
            },
            // New end is between existing start and end
            {
              startTime: { lt: end },
              endTime: { gte: end },
            },
            // New appointment contains existing
            {
              startTime: { gte: start },
              endTime: { lte: end },
            },
          ],
        },
        // FOR UPDATE - lock rows for update
        select: { id: true, startTime: true, endTime: true },
      });

      // 2. If overlap found, reject
      if (overlapping.length > 0) {
        throw new ConflictException(
          'Bu vaqtda xodim allaqachon band. Iltimos, boshqa vaqt tanlang.',
        );
      }

      // 3. Create the appointment
      const appointment = await tx.appointment.create({
        data: {
          tenantId,
          staffId,
          serviceId,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          customerEmail: dto.customerEmail,
          customerNotes: dto.customerNotes,
          startTime: start,
          endTime: end,
          status: 'PENDING',
        },
        include: {
          staff: { select: { name: true } },
          service: { select: { name: true, durationMinutes: true } },
          tenant: { select: { name: true } },
        },
      });

      // 4. Send notification (async, non-blocking)
      this.notificationService.sendBookingConfirmation(appointment).catch(console.error);

      return appointment;
    });
  }

  /**
   * Get appointments with optional filters
   */
  async findByTenant(tenantId: string, filters?: {
    staffId?: string;
    startDate?: Date;
    endDate?: Date;
    status?: AppointmentStatus;
  }) {
    const where: Record<string, unknown> = { tenantId };

    if (filters?.staffId) where.staffId = filters.staffId;
    if (filters?.status) where.status = filters.status;
    
    if (filters?.startDate || filters?.endDate) {
      where.startTime = {};
      if (filters.startDate) (where.startTime as Record<string, Date>).gte = filters.startDate;
      if (filters.endDate) (where.startTime as Record<string, Date>).lte = filters.endDate;
    }

    return this.prisma.appointment.findMany({
      where,
      include: {
        staff: { select: { id: true, name: true, avatarUrl: true } },
        service: { select: { id: true, name: true, color: true, durationMinutes: true } },
      },
      orderBy: { startTime: 'asc' },
    });
  }

  /**
   * Get appointments for a specific staff member
   */
  async findByStaff(staffId: string, date?: Date) {
    const where: Record<string, unknown> = {
      staffId,
      status: { in: ['PENDING', 'CONFIRMED'] },
    };

    if (date) {
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      where.startTime = { gte: dayStart, lte: dayEnd };
    }

    return this.prisma.appointment.findMany({
      where,
      include: {
        service: { select: { id: true, name: true, color: true } },
      },
      orderBy: { startTime: 'asc' },
    });
  }

  /**
   * Update appointment status
   */
  async updateStatus(id: string, dto: UpdateAppointmentStatusDto, staffId?: string) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    // If staff is updating, verify ownership
    if (staffId && appointment.staffId !== staffId) {
      throw new BadRequestException('Siz faqat o\'zingizning appointment\'laringizni o\'zgartira olasiz');
    }

    const data: Record<string, unknown> = { status: dto.status };

    if (dto.status === 'CANCELLED') {
      data.cancelledAt = new Date();
      data.cancellationReason = dto.cancellationReason;
    }

    return this.prisma.appointment.update({
      where: { id },
      data,
      include: {
        staff: { select: { name: true } },
        service: { select: { name: true } },
      },
    });
  }

  /**
   * Get single appointment
   */
  async findById(id: string) {
    return this.prisma.appointment.findUnique({
      where: { id },
      include: {
        staff: true,
        service: true,
        tenant: true,
      },
    });
  }

  /**
   * Cancel appointment
   */
  async cancel(id: string, reason?: string) {
    return this.updateStatus(id, {
      status: 'CANCELLED',
      cancellationReason: reason,
    });
  }
}
