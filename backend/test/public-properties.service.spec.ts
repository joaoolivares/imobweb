import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../src/database/prisma.service';
import { StorageProvider } from '../src/modules/media/storage-provider';
import { PublicPropertiesService } from '../src/modules/public-properties/public-properties.service';

describe('PublicPropertiesService', () => {
  const tenant = { id: 'tenant-1' };
  const property = {
    id: 'property-1',
    tenantId: tenant.id,
    publicSlug: 'apartamento-centro',
    title: 'Apartamento Centro',
    propertyType: 'APARTMENT',
    transactionType: 'SALE',
    status: 'AVAILABLE',
    price: 25000000,
    areaM2: 80,
    bedrooms: 2,
    bathrooms: 1,
    parkingSpaces: 1,
    description: 'Próximo ao parque.',
    address: 'Rua privada, 100',
    neighborhood: 'Centro',
    city: 'Porto Alegre',
    state: 'RS',
    zipCode: '90000-000',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    media: [
      {
        url: 'https://storage.example/photo.jpg',
        storageKey: 'tenants/tenant-1/photo.jpg',
        position: 0,
        width: 1200,
        height: 800,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ],
  };

  let tenantFindFirst: jest.Mock;
  let propertyFindMany: jest.Mock;
  let propertyCount: jest.Mock;
  let propertyFindFirst: jest.Mock;
  let getUrl: jest.Mock;
  let service: PublicPropertiesService;

  beforeEach(() => {
    tenantFindFirst = jest.fn().mockResolvedValue(tenant);
    propertyFindMany = jest.fn().mockResolvedValue([property]);
    propertyCount = jest.fn().mockResolvedValue(1);
    propertyFindFirst = jest.fn().mockResolvedValue(property);
    getUrl = jest.fn().mockResolvedValue('https://cdn.example/photo.jpg');
    const prisma = {
      tenant: { findFirst: tenantFindFirst },
      property: {
        findMany: propertyFindMany,
        count: propertyCount,
        findFirst: propertyFindFirst,
      },
    } as unknown as PrismaService;
    service = new PublicPropertiesService(prisma, { getUrl } as unknown as StorageProvider);
  });

  it('lists only available properties for the resolved tenant and filters location and budget', async () => {
    const result = await service.findAvailableByMerchant('IMOB-UM', {
      page: 1,
      limit: 24,
      city: 'Porto Alegre',
      propertyType: 'APARTMENT',
      minPrice: 20000000,
      maxPrice: 30000000,
    });

    expect(tenantFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { OR: [{ slug: 'imob-um' }, { settings: { customDomain: 'imob-um' } }] },
      })
    );
    expect(propertyFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tenantId: tenant.id,
          status: 'AVAILABLE',
          propertyType: 'APARTMENT',
          city: { contains: 'Porto Alegre', mode: 'insensitive' },
          price: { gte: 20000000, lte: 30000000 },
        }),
        skip: 0,
        take: 24,
      })
    );
    expect(result).toMatchObject({
      total: 1,
      data: [{ slug: property.publicSlug, photos: [{ url: 'https://cdn.example/photo.jpg' }] }],
    });
    expect(result.data[0]).not.toHaveProperty('address');
    expect(result.data[0]).not.toHaveProperty('zipCode');
    expect(getUrl).toHaveBeenCalledWith('tenants/tenant-1/photo.jpg');
  });

  it('returns a public detail only within the requested tenant and for available properties', async () => {
    const result = await service.findByMerchantAndSlug('imob-um', property.publicSlug);

    expect(propertyFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: tenant.id, publicSlug: property.publicSlug, status: 'AVAILABLE' },
      })
    );
    expect(result).toMatchObject({ title: property.title, city: property.city });
    expect(result).not.toHaveProperty('address');
  });

  it('does not disclose properties when the public store identifier is unknown', async () => {
    tenantFindFirst.mockResolvedValue(null);

    await expect(
      service.findAvailableByMerchant('unknown', { page: 1, limit: 24 })
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(propertyFindMany).not.toHaveBeenCalled();
  });

  it('does not return unavailable properties by slug', async () => {
    propertyFindFirst.mockResolvedValue(null);

    await expect(
      service.findByMerchantAndSlug('imob-um', property.publicSlug)
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
