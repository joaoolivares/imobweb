import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { FuelType, TransmissionType } from '../vehicle.enums';
import { VehicleStatus } from '../vehicle-status.enum';

export class CreateVehicleDto {
  @ApiPropertyOptional({ enum: VehicleStatus, default: VehicleStatus.AVAILABLE })
  @IsEnum(VehicleStatus)
  @IsOptional()
  status?: VehicleStatus;

  @ApiProperty()
  @IsString()
  brand!: string;

  @ApiProperty()
  @IsString()
  model!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  version?: string;

  @ApiProperty({ minimum: 1886 })
  @Type(() => Number)
  @IsInt()
  @Min(1886)
  @Max(2100)
  year!: number;

  @ApiProperty({ minimum: 1886 })
  @Type(() => Number)
  @IsInt()
  @Min(1886)
  @Max(2100)
  modelYear!: number;

  @ApiProperty({ minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  mileage!: number;

  @ApiProperty()
  @IsString()
  color!: string;

  @ApiProperty({ enum: FuelType })
  @IsEnum(FuelType)
  fuelType!: FuelType;

  @ApiProperty({ enum: TransmissionType })
  @IsEnum(TransmissionType)
  transmission!: TransmissionType;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  engine?: string;

  @ApiPropertyOptional({ minimum: 2, maximum: 6 })
  @Type(() => Number)
  @IsInt()
  @Min(2)
  @Max(6)
  @IsOptional()
  doors?: number;

  @ApiProperty({ minimum: 0, description: 'Preço em centavos' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  price!: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  licensePlate?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  renavam?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  chassis?: string;
}
