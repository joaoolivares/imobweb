import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsOptional,
  IsString,
  IsArray,
  IsUUID,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CampaignStatus } from '@prisma/client';
import { CampaignBlockDto } from './campaign-block.dto';

export class CreateCampaignDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @Type(() => Date)
  @IsDate()
  startAt!: Date;

  @Type(() => Date)
  @IsDate()
  endAt!: Date;

  @IsEnum(CampaignStatus)
  @IsOptional()
  status?: CampaignStatus;

  @IsString()
  @IsOptional()
  coverImage?: string;

  @IsArray()
  @IsUUID(4, { each: true })
  @IsOptional()
  vehicleIds?: string[];

  @IsArray()
  @ValidateNested({ each: true })
  @IsOptional()
  blocks?: CampaignBlockDto[];
}
