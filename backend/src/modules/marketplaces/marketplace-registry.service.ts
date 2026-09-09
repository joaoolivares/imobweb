import { Injectable } from '@nestjs/common';
import { Marketplace } from '@prisma/client';
import { MarketplaceProvider, MarketplaceProviderRegistry } from './marketplace-provider';

@Injectable()
export class MarketplaceRegistryService implements MarketplaceProviderRegistry {
  private readonly providers = new Map<Marketplace, MarketplaceProvider>();

  constructor(providers: MarketplaceProvider[]) {
    for (const provider of providers) this.providers.set(provider.marketplace, provider);
  }

  get(marketplace: Marketplace): MarketplaceProvider {
    const provider = this.providers.get(marketplace);
    if (!provider) throw new Error(`No provider registered for ${marketplace}`);
    return provider;
  }
}
