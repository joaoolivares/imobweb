import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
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

  @IsUUID(4)
  @IsOptional()
  propertyId?: string;
}

export class UpdateLeadDto {
  @IsString()
  @MinLength(2)
  @IsOptional()
  name?: string;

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

  @IsUUID(4)
  @IsOptional()
  propertyId?: string | null;

  @IsBoolean()
  @IsOptional()
  needsAction?: boolean;

  @IsEnum(LeadStatus)
  @IsOptional()
  status?: LeadStatus;

  @IsDateString()
  @IsOptional()
  visitAt?: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  proposalAmount?: number;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  lostReason?: string;
}

export class MoveLeadDto {
  @IsEnum(LeadStatus)
  status!: LeadStatus;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  position?: number;

  @IsDateString()
  @IsOptional()
  visitAt?: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  proposalAmount?: number;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  lostReason?: string;
}

export class CreateLeadNoteDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content!: string;
}
