
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  BadRequestException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Tenant Context Interceptor
 * 
 * Extracts tenant from:
 * 1. subdomain in hostname (salon-1.booking.com)
 * 2. X-Tenant-ID header
 * 3. JWT token tenantId
 * 
 * Attaches tenant to request object
 */
@Injectable()
export class TenantInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  async intercept(context: ExecutionContext, next: any): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    let tenant = null;
    let tenantId: string | null = null;

    // 1. Check subdomain
    const hostname = request.headers.host || '';
    const subdomain = hostname.split('.')[0];

    if (subdomain && subdomain !== 'localhost' && subdomain !== 'www') {
      tenant = await this.prisma.tenant.findUnique({
        where: { subdomain },
      });

      if (tenant) {
        tenantId = tenant.id;
      }
    }

    // 2. Check X-Tenant-ID header
    if (!tenant && request.headers['x-tenant-id']) {
      tenantId = request.headers['x-tenant-id'];
      tenant = await this.prisma.tenant.findUnique({
        where: { id: tenantId },
      });
    }

    // 3. Check JWT token (for authenticated routes)
    if (!tenant && request.user?.tenantId) {
      tenantId = request.user.tenantId;
      tenant = await this.prisma.tenant.findUnique({
        where: { id: tenantId },
      });
    }

    // 4. Check URL param (/:tenantId/...)
    if (!tenant && request.params?.tenantId) {
      tenantId = request.params.tenantId;
      tenant = await this.prisma.tenant.findUnique({
        where: { id: tenantId },
      });
    }

    if (!tenant) {
      throw new BadRequestException('Tenant not found');
    }

    request.tenant = tenant;
    request.tenantId = tenant.id;

    return next.handle();
  }
}
