import { IsOptional, IsInt, IsEnum } from 'class-validator';
import { CampaignBlockType } from '@prisma/client';

export class CampaignBlockDto {
  @IsEnum(CampaignBlockType)
  type!: CampaignBlockType;

  @IsOptional()
  @IsInt()
  position?: number;

  @IsOptional()
  config: Record<string, any> = {};
}
