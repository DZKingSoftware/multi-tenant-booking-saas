
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateStaffDto, UpdateStaffDto } from './dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class StaffService {
  constructor(private prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateStaffDto) {
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    return this.prisma.staff.create({
      data: {
        ...dto,
        password: hashedPassword,
        tenantId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        tenantId: true,
        isActive: true,
      },
    });
  }

  async findById(id: string) {
    const staff = await this.prisma.staff.findUnique({
      where: { id },
      include: {
        workSchedules: { where: { isActive: true } },
        breaks: { where: { isActive: true } },
        services: { include: { service: true } },
      },
    });

    if (!staff) {
      throw new NotFoundException('Staff not found');
    }

    return staff;
  }

  async findByEmail(email: string) {
    return this.prisma.staff.findUnique({
      where: { email },
    });
  }

  async findByTenant(tenantId: string) {
    return this.prisma.staff.findMany({
      where: { tenantId, isActive: true },
      include: {
        workSchedules: { where: { isActive: true } },
        breaks: { where: { isActive: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async update(id: string, dto: UpdateStaffDto) {
    const data: Record<string, unknown> = { ...dto };

    if (dto.password) {
      data.password = await bcrypt.hash(dto.password, 10);
    }

    try {
      return await this.prisma.staff.update({
        where: { id },
        data,
      });
    } catch {
      throw new ConflictException('Email already exists');
    }
  }

  async validatePassword(staff: { password: string }, password: string): Promise<boolean> {
    return bcrypt.compare(password, staff.password);
  }

  async setDefaultSchedule(staffId: string) {
    // Default: Monday to Friday, 09:00-18:00
    const defaultSchedules = [
      { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' },
      { dayOfWeek: 2, startTime: '09:00', endTime: '18:00' },
      { dayOfWeek: 3, startTime: '09:00', endTime: '18:00' },
      { dayOfWeek: 4, startTime: '09:00', endTime: '18:00' },
      { dayOfWeek: 5, startTime: '09:00', endTime: '18:00' },
    ];

    // Default: Lunch break 13:00-14:00, Mon-Fri
    const defaultBreaks = [1, 2, 3, 4, 5].map((day) => ({
      dayOfWeek: day,
      startTime: '13:00',
      endTime: '14:00',
      name: 'Tushlik tanaffusi',
    }));

    await this.prisma.workSchedule.createMany({
      data: defaultSchedules.map((s) => ({ ...s, staffId })),
    });

    await this.prisma.break.createMany({
      data: defaultBreaks.map((b) => ({ ...b, staffId })),
    });
  }
}
