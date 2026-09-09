import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { MediaType } from '@prisma/client';

export class UpdateMediaDto {
  @IsEnum(MediaType)
  @IsOptional()
  type?: MediaType;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(999)
  @IsOptional()
  position?: number;
}
