import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PropertyStatus, PropertyTransactionType, PropertyType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  Matches,
} from 'class-validator';

export class CreatePropertyDto {
  @ApiProperty({ minLength: 3, maxLength: 120 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  title!: string;

  @ApiProperty({ enum: PropertyType })
  @IsEnum(PropertyType)
  propertyType!: PropertyType;

  @ApiProperty({ enum: PropertyTransactionType })
  @IsEnum(PropertyTransactionType)
  transactionType!: PropertyTransactionType;

  @ApiPropertyOptional({ enum: PropertyStatus, default: PropertyStatus.AVAILABLE })
  @IsEnum(PropertyStatus)
  @IsOptional()
  status?: PropertyStatus;

  @ApiProperty({ minimum: 0, description: 'Preço em centavos' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  price!: number;

  @ApiPropertyOptional({ minimum: 0, description: 'Área em metros quadrados' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  areaM2?: number | null;

  @ApiPropertyOptional({ minimum: 0, maximum: 50, default: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  bedrooms = 0;

  @ApiPropertyOptional({ minimum: 0, maximum: 50, default: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  bathrooms = 0;

  @ApiPropertyOptional({ minimum: 0, maximum: 50, default: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  parkingSpaces = 0;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsString()
  @MaxLength(5000)
  @IsOptional()
  description?: string | null;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsString()
  @MaxLength(200)
  @IsOptional()
  address?: string | null;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsString()
  @MaxLength(100)
  @IsOptional()
  neighborhood?: string | null;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsString()
  @MaxLength(100)
  @IsOptional()
  city?: string | null;

  @ApiPropertyOptional({ example: 'SP' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @Matches(/^[A-Z]{2}$/)
  @IsOptional()
  state?: string | null;

  @ApiPropertyOptional({ example: '01310-100' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/^\d{5}-?\d{3}$/)
  @IsOptional()
  zipCode?: string | null;
}
