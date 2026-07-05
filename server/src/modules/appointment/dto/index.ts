
import { IsString, IsOptional, IsEmail, IsDateString, IsEnum } from 'class-validator';

export class CreateAppointmentDto {
  @IsString()
  staffId: string;

  @IsString()
  serviceId: string;

  @IsDateString()
  startTime: string;

  @IsDateString()
  endTime: string;

  @IsString()
  customerName: string;

  @IsString()
  customerPhone: string;

  @IsEmail()
  @IsOptional()
  customerEmail?: string;

  @IsString()
  @IsOptional()
  customerNotes?: string;
}

export class UpdateAppointmentStatusDto {
  @IsEnum(['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'])
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';

  @IsString()
  @IsOptional()
  cancellationReason?: string;
}
