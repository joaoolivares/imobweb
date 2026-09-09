import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { Role } from '../users/roles.enum';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { ListVehiclesDto } from './dto/list-vehicles.dto';
import { PaginatedVehiclesDto, VehicleResponseDto } from './dto/vehicle.response.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { VehicleStatus } from './vehicle-status.enum';

@Injectable()
export class VehiclesService {
  constructor(private prisma: PrismaService) {}

  async create(tenantId: string, createVehicleDto: CreateVehicleDto): Promise<VehicleResponseDto> {
    try {
      return await this.prisma.vehicle.create({
        data: {
          ...createVehicleDto,
          publicSlug: await this.generatePublicSlug(createVehicleDto.brand, createVehicleDto.model),
          status: createVehicleDto.status ?? VehicleStatus.AVAILABLE,
          tenantId,
        },
      });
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
      }),
      this.prisma.vehicle.count({ where }),
    ]);

    return {
      data,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(tenantId: string, id: string): Promise<VehicleResponseDto> {
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id, tenantId } });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID ${id} not found`);
    }
    return vehicle;
  }

  async update(
    tenantId: string,
    id: string,
    updateVehicleDto: UpdateVehicleDto
  ): Promise<VehicleResponseDto> {
    await this.ensureExists(tenantId, id);
    try {
      return await this.prisma.vehicle.update({
        where: { id_tenantId: { id, tenantId } },
        data: updateVehicleDto,
      });
    } catch (error) {
      this.throwConflict(error);
    }
  }

  async remove(tenantId: string, id: string): Promise<VehicleResponseDto> {
    await this.ensureExists(tenantId, id);
    return this.prisma.vehicle.delete({
      where: { id_tenantId: { id, tenantId } },
    });
  }

  canDelete(role: Role): boolean {
    return [Role.OWNER, Role.ADMIN, Role.MANAGER].includes(role);
  }

  private async ensureExists(tenantId: string, id: string): Promise<void> {
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id, tenantId } });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID ${id} not found`);
    }
  }

  private async generatePublicSlug(brand: string, model: string): Promise<string> {
    const base =
      `${brand}-${model}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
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
}
