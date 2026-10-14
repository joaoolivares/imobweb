import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageProvider, STORAGE_PROVIDER } from '../media/storage-provider';
import { Role } from '../users/roles.enum';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { ListVehiclesDto } from './dto/list-vehicles.dto';
import { PaginatedVehiclesDto, VehicleResponseDto } from './dto/vehicle.response.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { VehicleStatus } from './vehicle-status.enum';
import { VEHICLE_MODELS_BY_BRAND, VehicleBrand } from './vehicle-catalog.enum';

@Injectable()
export class VehiclesService {
  constructor(
    public prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider
  ) {}

  getVehicleBrands(): string[] {
    return Object.values(VehicleBrand);
  }

  getVehicleModels(brand: string): string[] {
    const matchingBrand = Object.values(VehicleBrand).find(
      value => value.toLocaleLowerCase() === brand.toLocaleLowerCase()
    );
    return matchingBrand ? [...VEHICLE_MODELS_BY_BRAND[matchingBrand]] : [];
  }

  public async toVehicleResponse(vehicle: any): Promise<VehicleResponseDto> {
    const mediaUrls = await Promise.all((vehicle.media ?? []).map((media: { url: string; storageKey?: string }) =>
      media.storageKey?.startsWith('tenants/') ? this.storage.getUrl(media.storageKey) : media.url
    ));
    return {
      id: vehicle.id,
      publicSlug: vehicle.publicSlug,
      tenantId: vehicle.tenantId,
      status: vehicle.status,
      brand: vehicle.brand,
      model: vehicle.model,
      version: vehicle.version,
      year: vehicle.year,
      modelYear: vehicle.modelYear,
      mileage: vehicle.mileage,
      color: vehicle.color,
      fuelType: vehicle.fuelType,
      transmission: vehicle.transmission,
      engine: vehicle.engine,
      doors: vehicle.doors,
      price: vehicle.price,
      description: vehicle.description,
      licensePlate: vehicle.licensePlate,
      renavam: vehicle.renavam,
      chassis: vehicle.chassis,
      createdAt: vehicle.createdAt,
      updatedAt: vehicle.updatedAt,
      mediaUrls,
    };
  }

  async create(tenantId: string, createVehicleDto: CreateVehicleDto): Promise<VehicleResponseDto> {
    try {
      const vehicle = await this.prisma.vehicle.create({
        data: {
          ...createVehicleDto,
          publicSlug: await this.generatePublicSlug(createVehicleDto.brand, createVehicleDto.model),
          status: createVehicleDto.status ?? VehicleStatus.AVAILABLE,
          tenantId,
        },
      });
      return this.toVehicleResponse(vehicle);
    } catch (error) {
      this.throwConflict(error);
    }
  }

  async findAll(tenantId: string, query: ListVehiclesDto): Promise<PaginatedVehiclesDto> {
    const { page, limit } = query;
    const where: Prisma.VehicleWhereInput = {
      tenantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.brand ? { brand: { contains: query.brand, mode: 'insensitive' } } : {}),
      ...(query.model ? { model: { contains: query.model, mode: 'insensitive' } } : {}),
      ...(query.year ? { year: query.year } : {}),
      ...(query.search
        ? {
            OR: [
              { brand: { contains: query.search, mode: 'insensitive' } },
              { model: { contains: query.search, mode: 'insensitive' } },
              { version: { contains: query.search, mode: 'insensitive' } },
              { licensePlate: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...this.rangeFilter('price', query.minPrice, query.maxPrice),
      ...this.rangeFilter('mileage', query.minMileage, query.maxMileage),
    };
    const orderBy = { [query.sortBy]: query.sortOrder } as Prisma.VehicleOrderByWithRelationInput;

    const [data, total] = await Promise.all([
      this.prisma.vehicle.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          media: {
            select: {
              url: true,
              storageKey: true,
            },
          },
        },
      }),
      this.prisma.vehicle.count({ where }),
    ]);

    return {
      data: await Promise.all(data.map(v => this.toVehicleResponse(v))),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(tenantId: string, id: string): Promise<VehicleResponseDto> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, tenantId },
      include: {
        media: {
          select: {
            url: true,
            storageKey: true,
          },
        },
      },
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID ${id} not found`);
    }
    return this.toVehicleResponse(vehicle);
  }

  async update(
    tenantId: string,
    id: string,
    updateVehicleDto: UpdateVehicleDto
  ): Promise<VehicleResponseDto> {
    await this.ensureExists(tenantId, id);
    try {
      const vehicle = await this.prisma.vehicle.update({
        where: { id_tenantId: { id, tenantId } },
        data: updateVehicleDto,
        include: {
          media: {
            select: {
              url: true,
              storageKey: true,
            },
          },
        },
      });
      return this.toVehicleResponse(vehicle);
    } catch (error) {
      this.throwConflict(error);
    }
  }
  async remove(tenantId: string, id: string): Promise<VehicleResponseDto> {
    await this.ensureExists(tenantId, id);
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, tenantId },
      include: {
        media: {
          select: {
            url: true,
            storageKey: true,
          },
        },
      },
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID ${id} not found`);
    }
    await this.prisma.vehicle.delete({
      where: { id_tenantId: { id, tenantId } },
    });
    return this.toVehicleResponse(vehicle);
  }

  canDelete(role: Role): boolean {
    return [Role.OWNER, Role.ADMIN, Role.MANAGER].includes(role);
  }

  async ensureExists(tenantId: string, id: string): Promise<void> {
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id, tenantId } });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID ${id} not found`);
    }
  }

  private async generatePublicSlug(brand: string, model: string): Promise<string> {
    const base =
      `${brand}-${model}`
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'vehicle';
    let slug = base;
    let suffix = 1;
    while (await this.prisma.vehicle.findFirst({ where: { publicSlug: slug } })) {
      suffix += 1;
      slug = `${base}-${suffix}`;
    }
    return slug;
  }

  private rangeFilter(field: 'price' | 'mileage', min?: number, max?: number) {
    if (min === undefined && max === undefined) {
      return {};
    }
    return {
      [field]: {
        ...(min !== undefined ? { gte: min } : {}),
        ...(max !== undefined ? { lte: max } : {}),
      },
    };
  }

  private throwConflict(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('Vehicle identifier already exists');
    }
    throw error;
  }
  async findOneBySlug(slug: string, trackView = false): Promise<any> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { publicSlug: slug },
      include: {
        media: {
          select: {
            url: true,
            storageKey: true,
          },
        },
      },
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with slug ${slug} not found`);
    }
    if (trackView) {
      await this.prisma.vehicle.update({
        where: { id_tenantId: { id: vehicle.id, tenantId: vehicle.tenantId } },
        data: { viewCount: { increment: 1 } },
      });
    }
    return vehicle;
  }
}
