import { IsEnum, IsObject, IsOptional } from 'class-validator';
import { Marketplace, MarketplaceConnectionStatus } from '@prisma/client';

export class CreateMarketplaceConnectionDto {
  @IsEnum(Marketplace)
  marketplace!: Marketplace;

  @IsObject()
  credentials!: Record<string, string>;

  @IsEnum(MarketplaceConnectionStatus)
  @IsOptional()
  status?: MarketplaceConnectionStatus;
}
