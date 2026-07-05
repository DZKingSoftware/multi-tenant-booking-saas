
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET') || 'super-secret',
    });
  }

  async validate(payload: { sub: string; email: string; role: string; tenantId: string }) {
    const staff = await this.prisma.staff.findUnique({
      where: { id: payload.sub },
    });

    if (!staff || !staff.isActive) {
      throw new UnauthorizedException('Xodim topilmadi yoki faol emas');
    }

    return {
      id: staff.id,
      email: staff.email,
      role: staff.role,
      tenantId: staff.tenantId,
    };
  }
}
