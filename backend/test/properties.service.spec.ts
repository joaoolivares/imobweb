import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../src/database/prisma.service';
import { PropertiesService } from '../src/modules/properties/properties.service';

describe('PropertiesService', () => {
  const property = {
    findFirst: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    create: jest.fn(),
  };
  const prisma = { property } as unknown as PrismaService;
  const storage = {
    upload: jest.fn(),
    delete: jest.fn(),
    getUrl: jest.fn(),
  };
  const service = new PropertiesService(prisma, storage);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('scopes property lookup to the active tenant', async () => {
    property.findFirst.mockResolvedValue(null);

    await expect(service.findOne('tenant-a', 'property-id')).rejects.toBeInstanceOf(
      NotFoundException
    );
    expect(property.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'property-id', tenantId: 'tenant-a' } })
    );
  });

  it('applies the tenant boundary to paginated property searches', async () => {
    property.findMany.mockResolvedValue([]);
    property.count.mockResolvedValue(0);

    const result = await service.findAll('tenant-a', {
      page: 1,
      limit: 20,
      search: 'centro',
    });

    expect(property.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ tenantId: 'tenant-a' }),
        skip: 0,
        take: 20,
      })
    );
    expect(property.count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ tenantId: 'tenant-a' }),
      })
    );
    expect(result).toMatchObject({ data: [], page: 1, limit: 20, total: 0, totalPages: 0 });
  });
});
