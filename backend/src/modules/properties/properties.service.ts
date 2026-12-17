import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Property, PropertyMedia } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageProvider, STORAGE_PROVIDER } from '../media/storage-provider';
import { CreatePropertyDto } from './dto/create-property.dto';
import { ListPropertiesDto } from './dto/list-properties.dto';
import { PaginatedPropertiesDto, PropertyResponseDto } from './dto/property.response.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

type PropertyWithMedia = Property & { media?: PropertyMedia[] };

@Injectable()
export class PropertiesService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider
  ) {}

  async create(tenantId: string, dto: CreatePropertyDto): Promise<PropertyResponseDto> {
    let property: Property;
    try {
      property = await this.prisma.property.create({
        data: {
          ...dto,
          publicSlug: await this.generatePublicSlug(dto.title),
          tenantId,
        },
      });
    } catch (error) {
      this.throwConflict(error);
    }
    return this.toResponse(property);
  }

  async findAll(tenantId: string, query: ListPropertiesDto): Promise<PaginatedPropertiesDto> {
    const { page, limit } = query;
    const where: Prisma.PropertyWhereInput = {
      tenantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.propertyType ? { propertyType: query.propertyType } : {}),
      ...(query.transactionType ? { transactionType: query.transactionType } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
              { address: { contains: query.search, mode: 'insensitive' } },
              { neighborhood: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const orderBy: Prisma.PropertyOrderByWithRelationInput = { createdAt: 'desc' };

    const [properties, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          media: {
            orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          },
        },
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      data: await Promise.all(properties.map(property => this.toResponse(property))),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(tenantId: string, id: string): Promise<PropertyResponseDto> {
    const property = await this.prisma.property.findFirst({
      where: { id, tenantId },
      include: {
        media: {
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });
    if (!property) {
      throw new NotFoundException('Imóvel não encontrado.');
    }
    return this.toResponse(property);
  }

  async update(tenantId: string, id: string, dto: UpdatePropertyDto): Promise<PropertyResponseDto> {
    await this.ensureExists(tenantId, id);
    let property: PropertyWithMedia;
    try {
      property = await this.prisma.property.update({
        where: { id_tenantId: { id, tenantId } },
        data: dto,
        include: {
          media: {
            orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          },
        },
      });
    } catch (error) {
      this.throwConflict(error);
    }
    return this.toResponse(property);
  }

  async remove(tenantId: string, id: string): Promise<PropertyResponseDto> {
    await this.ensureExists(tenantId, id);
    const [, property] = await this.prisma.$transaction([
      this.prisma.lead.updateMany({
        where: { tenantId, propertyId: id },
        data: { propertyId: null },
      }),
      this.prisma.property.delete({
        where: { id_tenantId: { id, tenantId } },
      }),
    ]);
    return this.toResponse(property);
  }

  private async ensureExists(tenantId: string, id: string): Promise<void> {
    const property = await this.prisma.property.findFirst({ where: { id, tenantId } });
    if (!property) {
      throw new NotFoundException('Imóvel não encontrado.');
    }
  }

  private async generatePublicSlug(title: string): Promise<string> {
    const base =
      title
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'imovel';
    let slug = base;
    let suffix = 1;
    while (await this.prisma.property.findFirst({ where: { publicSlug: slug } })) {
      suffix += 1;
      slug = `${base}-${suffix}`;
    }
    return slug;
  }

  private async toResponse(property: PropertyWithMedia): Promise<PropertyResponseDto> {
    const media = await Promise.all(
      (property.media ?? []).map(async photo => ({
        id: photo.id,
        propertyId: photo.propertyId,
        url: photo.storageKey.startsWith('tenants/')
          ? await this.storage.getUrl(photo.storageKey)
          : photo.url,
        position: photo.position,
        filename: photo.filename,
        mimeType: photo.mimeType,
        size: photo.size,
        width: photo.width,
        height: photo.height,
        createdAt: photo.createdAt,
        updatedAt: photo.updatedAt,
      }))
    );
    return {
      id: property.id,
      tenantId: property.tenantId,
      publicSlug: property.publicSlug,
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
      address: property.address,
      neighborhood: property.neighborhood,
      city: property.city,
      state: property.state,
      zipCode: property.zipCode,
      media,
      createdAt: property.createdAt,
      updatedAt: property.updatedAt,
    };
  }

  private throwConflict(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('Já existe um imóvel com este identificador.');
    }
    throw error;
  }
}
