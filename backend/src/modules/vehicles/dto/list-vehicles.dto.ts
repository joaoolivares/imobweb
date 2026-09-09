import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { VehicleStatus } from '../vehicle-status.enum';

export enum VehicleSortBy {
  CREATED_AT = 'createdAt',
  PRICE = 'price',
  YEAR = 'year',
  MILEAGE = 'mileage',
  BRAND = 'brand',
  MODEL = 'model',
}

export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

export class ListVehiclesDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit = 20;

  @IsEnum(VehicleStatus)
  @IsOptional()
  status?: VehicleStatus;

  @IsString()
  @IsOptional()
  brand?: string;

  @IsString()
  @IsOptional()
  model?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1886)
  @IsOptional()
  year?: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  minPrice?: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  maxPrice?: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  minMileage?: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  maxMileage?: number;

  @IsString()
  @IsOptional()
  search?: string;

  @IsEnum(VehicleSortBy)
  @IsOptional()
  sortBy: VehicleSortBy = VehicleSortBy.CREATED_AT;

  @IsEnum(SortOrder)
  @IsOptional()
  sortOrder: SortOrder = SortOrder.DESC;
}
