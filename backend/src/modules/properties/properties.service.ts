import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Property } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { ListPropertiesDto } from './dto/list-properties.dto';
import { PaginatedPropertiesDto, PropertyResponseDto } from './dto/property.response.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

@Injectable()
export class PropertiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, dto: CreatePropertyDto): Promise<PropertyResponseDto> {
    try {
      const property = await this.prisma.property.create({
        data: {
          ...dto,
          publicSlug: await this.generatePublicSlug(dto.title),
          tenantId,
        },
      });
      return this.toResponse(property);
    } catch (error) {
      this.throwConflict(error);
    }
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
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      data: properties.map(property => this.toResponse(property)),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(tenantId: string, id: string): Promise<PropertyResponseDto> {
    const property = await this.prisma.property.findFirst({ where: { id, tenantId } });
    if (!property) {
      throw new NotFoundException('Imóvel não encontrado.');
    }
    return this.toResponse(property);
  }

  async update(tenantId: string, id: string, dto: UpdatePropertyDto): Promise<PropertyResponseDto> {
    await this.ensureExists(tenantId, id);
    try {
      const property = await this.prisma.property.update({
        where: { id_tenantId: { id, tenantId } },
        data: dto,
      });
      return this.toResponse(property);
    } catch (error) {
      this.throwConflict(error);
    }
  }

  async remove(tenantId: string, id: string): Promise<PropertyResponseDto> {
    await this.ensureExists(tenantId, id);
    const property = await this.prisma.property.delete({
      where: { id_tenantId: { id, tenantId } },
    });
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

  private toResponse(property: Property): PropertyResponseDto {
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
