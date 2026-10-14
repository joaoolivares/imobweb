import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaType, VehicleStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageProvider, STORAGE_PROVIDER } from '../media/storage-provider';
import { Inject } from '@nestjs/common';
import { PublicVehicleResponseDto } from './dto/public-vehicle.response.dto';

@Injectable()
export class PublicVehiclesService {
  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider
  ) {}

  async findBySlug(slug: string): Promise<PublicVehicleResponseDto> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { publicSlug: slug, status: VehicleStatus.AVAILABLE },
      select: {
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
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          select: {
            type: true,
            storageKey: true,
            position: true,
            width: true,
            height: true,
          },
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException('Public vehicle not found');
    }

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
