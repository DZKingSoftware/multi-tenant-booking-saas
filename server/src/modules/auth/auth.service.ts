
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { StaffService } from '../staff/staff.service';

@Injectable()
export class AuthService {
  constructor(
    private staffService: StaffService,
    private jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const staff = await this.staffService.findByEmail(email);

    if (!staff) {
      throw new UnauthorizedException('Noto\'g\'ri email yoki parol');
    }

    const isValid = await this.staffService.validatePassword(staff, password);

    if (!isValid) {
      throw new UnauthorizedException('Noto\'g\'ri email yoki parol');
    }

    if (!staff.isActive) {
      throw new UnauthorizedException('Akkaunt faol emas');
    }

    const payload = {
      sub: staff.id,
      email: staff.email,
      role: staff.role,
      tenantId: staff.tenantId,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      staff: {
        id: staff.id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        tenantId: staff.tenantId,
      },
    };
  }

  async validateUser(payload: { sub: string }) {
    return this.staffService.findById(payload.sub);
  }
}
