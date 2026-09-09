import { Injectable } from '@nestjs/common';
import { Marketplace } from '@prisma/client';
import { MarketplaceUnavailableError } from './marketplace.errors';
import {
  MarketplaceCredentials,
  MarketplaceProvider,
  MarketplaceVehicle,
  PublishResult,
  PublicationStatusResult,
} from './marketplace-provider';

@Injectable()
export class WebmotorsProvider implements MarketplaceProvider {
  readonly marketplace = Marketplace.WEBMOTORS;

  async publishVehicle(
    _vehicle: MarketplaceVehicle,
    _credentials: MarketplaceCredentials
  ): Promise<PublishResult> {
    throw new MarketplaceUnavailableError(this.marketplace);
  }

  async updateVehicle(
    _externalId: string,
    _vehicle: MarketplaceVehicle,
    _credentials: MarketplaceCredentials
  ): Promise<void> {
    throw new MarketplaceUnavailableError(this.marketplace);
  }

  async removeVehicle(_externalId: string, _credentials: MarketplaceCredentials): Promise<void> {
    throw new MarketplaceUnavailableError(this.marketplace);
  }

  async getPublicationStatus(
    _externalId: string,
    _credentials: MarketplaceCredentials
  ): Promise<PublicationStatusResult> {
    throw new MarketplaceUnavailableError(this.marketplace);
  }
}
