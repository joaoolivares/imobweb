import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Property, PropertyMedia, PropertyStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { STORAGE_PROVIDER, StorageProvider } from '../media/storage-provider';
import { ListPublicPropertiesDto } from './dto/list-public-properties.dto';
import {
  PaginatedPublicPropertiesDto,
  PublicPropertyResponseDto,
} from './dto/public-property.response.dto';

type PublicPropertyRecord = Property & { media: PropertyMedia[] };

@Injectable()
export class PublicPropertiesService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider
  ) {}

  async findAvailableByMerchant(
    identifier: string,
    query: ListPublicPropertiesDto
  ): Promise<PaginatedPublicPropertiesDto> {
    const tenantId = await this.findTenantId(identifier);
    const where = this.buildWhere(tenantId, query);
    const [properties, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          media: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] },
        },
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      data: await Promise.all(properties.map(property => this.toResponse(property))),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async findByMerchantAndSlug(
    identifier: string,
    slug: string
  ): Promise<PublicPropertyResponseDto> {
    const tenantId = await this.findTenantId(identifier);
    const property = await this.prisma.property.findFirst({
      where: { tenantId, publicSlug: slug, status: PropertyStatus.AVAILABLE },
      include: {
        media: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] },
      },
    });
    if (!property) throw new NotFoundException('Public property not found');
    return this.toResponse(property);
  }

  private async findTenantId(identifier: string): Promise<string> {
    const normalizedIdentifier = identifier.trim().toLowerCase();
    const tenant = await this.prisma.tenant.findFirst({
      where: {
        OR: [{ slug: normalizedIdentifier }, { settings: { customDomain: normalizedIdentifier } }],
      },
      select: { id: true },
    });
    if (!tenant) throw new NotFoundException('Public merchant not found');
    return tenant.id;
  }

  private buildWhere(tenantId: string, query: ListPublicPropertiesDto): Prisma.PropertyWhereInput {
    const search = query.search?.trim();
    return {
      tenantId,
      status: PropertyStatus.AVAILABLE,
      ...(query.propertyType ? { propertyType: query.propertyType } : {}),
      ...(query.transactionType ? { transactionType: query.transactionType } : {}),
      ...(query.city ? { city: { contains: query.city.trim(), mode: 'insensitive' } } : {}),
      ...(query.neighborhood
        ? { neighborhood: { contains: query.neighborhood.trim(), mode: 'insensitive' } }
        : {}),
      ...(query.minPrice !== undefined || query.maxPrice !== undefined
        ? { price: { gte: query.minPrice, lte: query.maxPrice } }
        : {}),
      ...(query.minBedrooms !== undefined ? { bedrooms: { gte: query.minBedrooms } } : {}),
      ...(query.minArea !== undefined || query.maxArea !== undefined
        ? { areaM2: { gte: query.minArea, lte: query.maxArea } }
        : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { neighborhood: { contains: search, mode: 'insensitive' } },
              { city: { contains: search, mode: 'insensitive' } },
              { state: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
  }

  private async toResponse(property: PublicPropertyRecord): Promise<PublicPropertyResponseDto> {
    return {
      slug: property.publicSlug,
      title: property.title,
      propertyType: property.propertyType,
      transactionType: property.transactionType,
      status: property.status,
      price: property.price,
      areaM2: property.areaM2,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      parkingSpaces: property.parkingSpaces,
      description: property.description,
      neighborhood: property.neighborhood,
      city: property.city,
      state: property.state,
      photos: await Promise.all(
        property.media.map(async photo => ({
          url: photo.storageKey.startsWith('tenants/')
            ? await this.storage.getUrl(photo.storageKey)
            : photo.url,
          position: photo.position,
          width: photo.width,
          height: photo.height,
        }))
      ),
    };
  }
}
