
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateScheduleDto, WorkScheduleDto, BreakDto } from './dto';

@Injectable()
export class ScheduleService {
  constructor(private prisma: PrismaService) {}

  async getSchedule(staffId: string) {
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      include: {
        workSchedules: { where: { isActive: true }, orderBy: { dayOfWeek: 'asc' } },
        breaks: { where: { isActive: true }, orderBy: { dayOfWeek: 'asc' } },
      },
    });

    return {
      workSchedules: staff?.workSchedules || [],
      breaks: staff?.breaks || [],
    };
  }

  async updateSchedule(staffId: string, dto: UpdateScheduleDto) {
    return this.prisma.$transaction(async (tx) => {
      // Update work schedules
      if (dto.workSchedules !== undefined) {
        // Deactivate existing
        await tx.workSchedule.updateMany({
          where: { staffId },
          data: { isActive: false },
        });

        // Create new ones
        if (dto.workSchedules.length > 0) {
          await tx.workSchedule.createMany({
            data: dto.workSchedules.map((s: WorkScheduleDto) => ({
              staffId,
              dayOfWeek: s.dayOfWeek,
              startTime: s.startTime,
              endTime: s.endTime,
              isActive: true,
            })),
          });
        }
      }

      // Update breaks
      if (dto.breaks !== undefined) {
        // Deactivate existing
        await tx.break.updateMany({
          where: { staffId },
          data: { isActive: false },
        });

        // Create new ones
        if (dto.breaks.length > 0) {
          await tx.break.createMany({
            data: dto.breaks.map((b: BreakDto) => ({
              staffId,
              dayOfWeek: b.dayOfWeek,
              startTime: b.startTime,
              endTime: b.endTime,
              name: b.name || 'Tanaffus',
              isActive: true,
            })),
          });
        }
      }

      // Return updated schedule
      return this.getSchedule(staffId);
    });
  }

  /**
   * Check if staff is working at a given datetime
   */
  isWorkingAt(schedule: { startTime: string; endTime: string }[], datetime: Date): boolean {
    const dayOfWeek = datetime.getDay();
    const timeStr = datetime.toTimeString().slice(0, 5);

    const daySchedule = schedule.find((s) => s.dayOfWeek === dayOfWeek);
    if (!daySchedule) return false;

    return timeStr >= daySchedule.startTime && timeStr < daySchedule.endTime;
  }

  /**
   * Check if staff is on break at a given datetime
   */
  isOnBreakAt(breaks: { startTime: string; endTime: string }[], datetime: Date): boolean {
    const dayOfWeek = datetime.getDay();
    const timeStr = datetime.toTimeString().slice(0, 5);

    const dayBreaks = breaks.filter((b) => b.dayOfWeek === dayOfWeek);
    return dayBreaks.some((b) => timeStr >= b.startTime && timeStr < b.endTime);
  }
}
