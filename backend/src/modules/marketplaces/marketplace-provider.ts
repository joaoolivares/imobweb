import { Marketplace } from '@prisma/client';

export const MARKETPLACE_REGISTRY = Symbol('MARKETPLACE_REGISTRY');

export type MarketplaceVehicle = {
  id: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  modelYear: number;
  mileage: number;
  color: string;
  fuelType: string;
  transmission: string;
  engine: string | null;
  doors: number | null;
  price: number;
  description: string | null;
  publicSlug: string;
};

export type MarketplaceCredentials = Record<string, string>;

export type PublishResult = {
  externalId: string;
};

export type PublicationStatusResult = {
  status: 'PENDING' | 'PUBLISHED' | 'FAILED' | 'REMOVED' | 'SYNCING';
  errorMessage?: string;
};

export interface MarketplaceProvider {
  readonly marketplace: Marketplace;
  publishVehicle(
    vehicle: MarketplaceVehicle,
    credentials: MarketplaceCredentials
  ): Promise<PublishResult>;
  updateVehicle(
    externalId: string,
    vehicle: MarketplaceVehicle,
    credentials: MarketplaceCredentials
  ): Promise<void>;
  removeVehicle(externalId: string, credentials: MarketplaceCredentials): Promise<void>;
  getPublicationStatus(
    externalId: string,
    credentials: MarketplaceCredentials
  ): Promise<PublicationStatusResult>;
}

export interface MarketplaceProviderRegistry {
  get(marketplace: Marketplace): MarketplaceProvider;
}
