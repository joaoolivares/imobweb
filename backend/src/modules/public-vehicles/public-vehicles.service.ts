import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaType, Prisma, VehicleStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageProvider, STORAGE_PROVIDER } from '../media/storage-provider';
import { Inject } from '@nestjs/common';
import { PublicVehicleResponseDto } from './dto/public-vehicle.response.dto';

const publicVehicleSelect = {
  id: true,
  tenantId: true,
  publicSlug: true,
  brand: true,
  model: true,
  version: true,
  year: true,
  modelYear: true,
  mileage: true,
  price: true,
  description: true,
  status: true,
  color: true,
  fuelType: true,
  transmission: true,
  engine: true,
  doors: true,
  media: {
    where: { type: { not: MediaType.DOCUMENT } },
    orderBy: [{ position: 'asc' as const }, { createdAt: 'asc' as const }],
    select: { type: true, storageKey: true, position: true, width: true, height: true },
  },
} satisfies Prisma.VehicleSelect;

type PublicVehicleRecord = Prisma.VehicleGetPayload<{ select: typeof publicVehicleSelect }>;

@Injectable()
export class PublicVehiclesService {
  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider
  ) {}

  async findAvailableByMerchant(identifier: string): Promise<PublicVehicleResponseDto[]> {
    const normalizedIdentifier = identifier.trim().toLowerCase();
    const tenant = await this.prisma.tenant.findFirst({
      where: {
        OR: [{ slug: normalizedIdentifier }, { settings: { customDomain: normalizedIdentifier } }],
      },
      select: { id: true },
    });
    if (!tenant) throw new NotFoundException('Public merchant not found');

    const vehicles = await this.prisma.vehicle.findMany({
      where: { tenantId: tenant.id, status: VehicleStatus.AVAILABLE },
      orderBy: { viewCount: 'desc' },
      include: { media: true },
    });

    return Promise.all(
      vehicles.map(async vehicle => ({
        slug: vehicle.publicSlug,
        brand: vehicle.brand,
        model: vehicle.model,
        version: vehicle.version,
        year: vehicle.year,
        modelYear: vehicle.modelYear,
        mileage: vehicle.mileage,
        price: vehicle.price,
        description: vehicle.description,
        status: vehicle.status,
        characteristics: {
          color: vehicle.color,
          fuelType: vehicle.fuelType,
          transmission: vehicle.transmission,
          engine: vehicle.engine,
          doors: vehicle.doors,
        },
        photos: await Promise.all(
          vehicle.media
            .filter(photo => photo.type !== MediaType.DOCUMENT)
            .sort((first, second) => first.position - second.position)
            .map(async photo => ({
              type: photo.type,
              url: await this.storage.getUrl(photo.storageKey),
              position: photo.position,
              width: photo.width,
              height: photo.height,
            }))
        ),
      }))
    );
  }

  async findBySlug(slug: string): Promise<PublicVehicleResponseDto> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { publicSlug: slug, status: VehicleStatus.AVAILABLE },
      select: publicVehicleSelect,
    });

    if (!vehicle) {
      throw new NotFoundException('Public vehicle not found');
    }

    return this.toPublicVehicle(vehicle);
  }

  async findByMerchantAndSlug(identifier: string, slug: string): Promise<PublicVehicleResponseDto> {
    const normalizedIdentifier = identifier.trim().toLowerCase();
    const tenant = await this.prisma.tenant.findFirst({
      where: {
        OR: [{ slug: normalizedIdentifier }, { settings: { customDomain: normalizedIdentifier } }],
      },
      select: { id: true },
    });
    if (!tenant) throw new NotFoundException('Public merchant not found');

    const vehicle = await this.prisma.vehicle.findFirst({
      where: { tenantId: tenant.id, publicSlug: slug, status: VehicleStatus.AVAILABLE },
      select: publicVehicleSelect,
    });
    if (!vehicle) throw new NotFoundException('Public vehicle not found');

    return this.toPublicVehicle(vehicle);
  }

  private async toPublicVehicle(vehicle: PublicVehicleRecord): Promise<PublicVehicleResponseDto> {
    await this.prisma.vehicle.update({
      where: { id_tenantId: { id: vehicle.id, tenantId: vehicle.tenantId } },
      data: { viewCount: { increment: 1 } },
    });

    return {
      slug: vehicle.publicSlug,
      brand: vehicle.brand,
      model: vehicle.model,
      version: vehicle.version,
      year: vehicle.year,
      modelYear: vehicle.modelYear,
      mileage: vehicle.mileage,
      price: vehicle.price,
      description: vehicle.description,
      status: vehicle.status,
      characteristics: {
        color: vehicle.color,
        fuelType: vehicle.fuelType,
        transmission: vehicle.transmission,
        engine: vehicle.engine,
        doors: vehicle.doors,
      },
      photos: await Promise.all(
        vehicle.media.map(async photo => ({
          type: photo.type,
          url: await this.storage.getUrl(photo.storageKey),
          position: photo.position,
          width: photo.width,
          height: photo.height,
        }))
      ),
    };
  }
}
