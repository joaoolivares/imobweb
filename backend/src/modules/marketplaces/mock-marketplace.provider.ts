import { Injectable } from '@nestjs/common';
import { Marketplace } from '@prisma/client';
import {
  MarketplaceCredentials,
  MarketplaceProvider,
  MarketplaceVehicle,
  PublishResult,
  PublicationStatusResult,
} from './marketplace-provider';

@Injectable()
export class MockMarketplaceProvider implements MarketplaceProvider {
  readonly marketplace = Marketplace.WEBMOTORS;
  private readonly publications = new Map<string, string>();

  async publishVehicle(
    vehicle: MarketplaceVehicle,
    _credentials: MarketplaceCredentials
  ): Promise<PublishResult> {
    const externalId = `mock-${vehicle.id}`;
    this.publications.set(externalId, 'PUBLISHED');
    return { externalId };
  }

  async updateVehicle(
    externalId: string,
    _vehicle: MarketplaceVehicle,
    _credentials: MarketplaceCredentials
  ): Promise<void> {
    if (!this.publications.has(externalId)) throw new Error('Mock publication not found');
  }

  async removeVehicle(externalId: string, _credentials: MarketplaceCredentials): Promise<void> {
    this.publications.set(externalId, 'REMOVED');
  }

  async getPublicationStatus(
    externalId: string,
    _credentials: MarketplaceCredentials
  ): Promise<PublicationStatusResult> {
    const status = this.publications.get(externalId);
    if (!status) return { status: 'FAILED', errorMessage: 'Mock publication not found' };
    return { status: status as PublicationStatusResult['status'] };
  }
}
