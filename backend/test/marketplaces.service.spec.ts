import { NotFoundException } from '@nestjs/common';
import {
  Marketplace,
  MarketplaceConnectionStatus,
  MarketplacePublicationStatus,
} from '@prisma/client';
import { MarketplacesService } from '../src/modules/marketplaces/marketplaces.service';
import { MarketplaceProviderRegistry } from '../src/modules/marketplaces/marketplace-provider';
import { MarketplaceCredentialsCrypto } from '../src/modules/marketplaces/credentials.crypto';
import { InlineMarketplaceSyncQueue } from '../src/modules/marketplaces/marketplace-sync.queue';

const vehicle = {
  id: 'vehicle-1',
  tenantId: 'tenant-1',
  publicSlug: 'honda-civic',
  brand: 'Honda',
  model: 'Civic',
  version: 'Touring',
  year: 2024,
  modelYear: 2025,
  mileage: 1000,
  color: 'White',
  fuelType: 'FLEX',
  transmission: 'AUTOMATIC',
  engine: '1.5',
  doors: 4,
  price: 10000000,
  description: 'Vehicle',
};

function createPrismaMock() {
  const publication = {
    id: 'publication-1',
    tenantId: 'tenant-1',
    vehicleId: 'vehicle-1',
    marketplace: Marketplace.WEBMOTORS,
    externalId: 'external-1',
    status: MarketplacePublicationStatus.PUBLISHED,
    lastSyncAt: new Date(),
    errorMessage: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  return {
    vehicle: { findFirst: jest.fn().mockResolvedValue(vehicle) },
    marketplaceConnection: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'connection-1',
        tenantId: 'tenant-1',
        marketplace: Marketplace.WEBMOTORS,
        status: MarketplaceConnectionStatus.ACTIVE,
        credentials: 'encrypted',
      }),
    },
    marketplacePublication: {
      upsert: jest
        .fn()
        .mockResolvedValue({ ...publication, status: MarketplacePublicationStatus.SYNCING }),
      findUnique: jest.fn().mockResolvedValue(publication),
      update: jest
        .fn()
        .mockImplementation(async ({ data }: { data: Partial<typeof publication> }) => ({
          ...publication,
          ...data,
        })),
    },
  };
}

describe('MarketplacesService', () => {
  function createService(providerOverrides?: Partial<MarketplaceProviderRegistry>) {
    const prisma = createPrismaMock();
    const provider = {
      marketplace: Marketplace.WEBMOTORS,
      publishVehicle: jest.fn().mockResolvedValue({ externalId: 'external-1' }),
      updateVehicle: jest.fn().mockResolvedValue(undefined),
      removeVehicle: jest.fn().mockResolvedValue(undefined),
      getPublicationStatus: jest.fn().mockResolvedValue({ status: 'PUBLISHED' }),
    };
    const registry: MarketplaceProviderRegistry = {
      get: jest.fn().mockReturnValue(provider),
      ...providerOverrides,
    };
    const crypto = {
      decrypt: jest.fn().mockReturnValue({ apiKey: 'secret' }),
    } as unknown as MarketplaceCredentialsCrypto;
    return {
      service: new MarketplacesService(
        prisma as never,
        crypto,
        registry,
        new InlineMarketplaceSyncQueue()
      ),
      prisma,
      provider,
    };
  }

  it('publishes, updates, removes and checks status through the provider', async () => {
    const { service, provider } = createService();

    const published = await service.publish('tenant-1', 'vehicle-1', Marketplace.WEBMOTORS);
    expect(published.status).toBe(MarketplacePublicationStatus.PUBLISHED);
    await service.update('tenant-1', 'vehicle-1', Marketplace.WEBMOTORS);
    await service.remove('tenant-1', 'vehicle-1', Marketplace.WEBMOTORS);
    await service.status('tenant-1', 'vehicle-1', Marketplace.WEBMOTORS);

    expect(provider.publishVehicle).toHaveBeenCalled();
    expect(provider.updateVehicle).toHaveBeenCalledWith('external-1', expect.any(Object), {
      apiKey: 'secret',
    });
    expect(provider.removeVehicle).toHaveBeenCalledWith('external-1', { apiKey: 'secret' });
    expect(provider.getPublicationStatus).toHaveBeenCalled();
  });

  it('persists provider errors as FAILED without exposing credentials', async () => {
    const { service, provider, prisma } = createService();
    provider.publishVehicle.mockRejectedValue(new Error('Provider unavailable'));

    const result = await service.publish('tenant-1', 'vehicle-1', Marketplace.WEBMOTORS);

    expect(result.status).toBe(MarketplacePublicationStatus.FAILED);
    expect(result.errorMessage).toBe('Provider unavailable');
    expect(prisma.marketplacePublication.update).not.toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ credentials: expect.anything() }) })
    );
  });

  it('enforces tenant isolation before provider calls', async () => {
    const { service, prisma, provider } = createService();
    prisma.vehicle.findFirst.mockResolvedValue(null);

    await expect(
      service.publish('tenant-2', 'vehicle-1', Marketplace.WEBMOTORS)
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(provider.publishVehicle).not.toHaveBeenCalled();
    expect(prisma.vehicle.findFirst).toHaveBeenCalledWith({
      where: { id: 'vehicle-1', tenantId: 'tenant-2' },
    });
  });
});
