import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { FuelType, TransmissionType } from '../vehicle.enums';
import { VehicleStatus } from '../vehicle-status.enum';

// Campos vazios viram null para não violar as restrições @unique do banco.
const normalizeIdentifier = (uppercase: boolean) => ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return uppercase ? trimmed.toUpperCase().replace(/[\s-]/g, '') : trimmed.replace(/\s/g, '');
};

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

  @ApiPropertyOptional({ example: 'ABC1D23', description: 'Placa (padrão antigo ou Mercosul)' })
  @Transform(normalizeIdentifier(true))
  @IsString()
  @Matches(/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/, { message: 'Placa inválida. Use o formato ABC1234 ou ABC1D23.' })
  @IsOptional()
  licensePlate?: string | null;

  @ApiPropertyOptional({ example: '12345678901', description: 'Renavam (9 a 11 dígitos)' })
  @Transform(normalizeIdentifier(false))
  @IsString()
  @Matches(/^[0-9]{9,11}$/, { message: 'Renavam inválido. Informe de 9 a 11 dígitos.' })
  @IsOptional()
  renavam?: string | null;

  @ApiPropertyOptional({ example: '9BWZZZ377VT004251', description: 'Chassi (17 caracteres)' })
  @Transform(normalizeIdentifier(true))
  @IsString()
  @Matches(/^[A-HJ-NPR-Z0-9]{17}$/, { message: 'Chassi inválido. Informe 17 caracteres (sem I, O ou Q).' })
  @IsOptional()
  chassis?: string | null;
}
