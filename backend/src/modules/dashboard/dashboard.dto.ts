import { Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsEnum, IsInt, IsOptional, IsString, IsUUID, Min, MinLength } from 'class-validator';
import { LeadStatus } from '@prisma/client';

export class CreateLeadDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  message?: string;

  @IsUUID(4)
  @IsOptional()
  vehicleId?: string;
}

export class UpdateLeadDto {
  @IsEnum(LeadStatus)
  @IsOptional()
  status?: LeadStatus;

  @IsBoolean()
  @IsOptional()
  needsAction?: boolean;
}

export class CreateSaleDto {
  @IsUUID(4)
  vehicleId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  amount!: number;
}