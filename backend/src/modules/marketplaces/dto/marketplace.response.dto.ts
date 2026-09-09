import {
  Marketplace,
  MarketplaceConnectionStatus,
  MarketplacePublicationStatus,
} from '@prisma/client';

export class MarketplaceConnectionResponseDto {
  id!: string;
  marketplace!: Marketplace;
  status!: MarketplaceConnectionStatus;
  createdAt!: Date;
  updatedAt!: Date;
}

export class MarketplacePublicationResponseDto {
  id!: string;
  vehicleId!: string;
  marketplace!: Marketplace;
  externalId!: string | null;
  status!: MarketplacePublicationStatus;
  lastSyncAt!: Date | null;
  errorMessage!: string | null;
  createdAt!: Date;
  updatedAt!: Date;
}
