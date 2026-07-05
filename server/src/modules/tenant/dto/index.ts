
import { IsString, IsOptional, IsBoolean, IsInt, Min, Max } from 'class-validator';

export class CreateTenantDto {
  @IsString()
  name: string;

  @IsString()
  subdomain: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  timezone?: string;

  @IsString()
  @IsOptional()
  telegramBotToken?: string;

  @IsString()
  @IsOptional()
  telegramChatId?: string;
}

export class UpdateTenantDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  timezone?: string;

  @IsInt()
  @Min(0)
  @Max(120)
  @IsOptional()
  bookingBufferMins?: number;

  @IsInt()
  @Min(1)
  @Max(72)
  @IsOptional()
  cancellationHours?: number;

  @IsString()
  @IsOptional()
  telegramBotToken?: string;

  @IsString()
  @IsOptional()
  telegramChatId?: string;

  @IsString()
  @IsOptional()
  twilioAccountSid?: string;

  @IsString()
  @IsOptional()
  twilioAuthToken?: string;

  @IsString()
  @IsOptional()
  twilioPhoneNumber?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
