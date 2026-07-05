
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateServiceDto, UpdateServiceDto } from './dto';

@Injectable()
export class ServiceService {
  constructor(private prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateServiceDto) {
    return this.prisma.service.create({
      data: { ...dto, tenantId },
    });
  }

  async findByTenant(tenantId: string) {
    return this.prisma.service.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async findById(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
    });

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    return service;
  }

  async update(id: string, dto: UpdateServiceDto) {
    return this.prisma.service.update({
      where: { id },
      data: dto,
    });
  }

  async delete(id: string) {
    // Soft delete
    return this.prisma.service.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async assignStaff(serviceId: string, staffId: string) {
    return this.prisma.staffService.create({
      data: { serviceId, staffId },
    });
  }

  async unassignStaff(serviceId: string, staffId: string) {
    return this.prisma.staffService.delete({
      where: {
        staffId_serviceId: { staffId, serviceId },
      },
    });
  }
}
