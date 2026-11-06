import { ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { CampaignResponseDto } from './dto/campaign.response.dto';
import { STORAGE_PROVIDER, StorageProvider } from '../media/storage-provider';
import { campaignCoverKey, campaignCoverUrl } from './campaign-cover';

type CampaignWithVehiclesAndBlocks = Prisma.CampaignGetPayload<{
  include: {
    vehicles: { include: { vehicle: true } };
    blocks: true;
  };
}>;

@Injectable()
export class CampaignsService {
  private readonly logger = new Logger(CampaignsService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider
  ) {}

  async uploadCover(tenantId: string, id: string, file: Express.Multer.File) {
    const existing = await this.findCampaign(tenantId, id);
    const extensions: Record<string, string> = {
      'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif',
    };
    const uploaded = await this.storage.upload({
      key: `tenants/${tenantId}/campaigns/${id}/${randomUUID()}.${extensions[file.mimetype]}`,
      body: file.buffer,
      contentType: file.mimetype,
    });
    let updated: CampaignResponseDto;
    try {
      updated = await this.update(tenantId, id, { coverImage: uploaded.url });
    } catch (error) {
      await this.deleteCoverKey(uploaded.key);
      throw error;
    }
    await this.deleteCoverAsset(tenantId, id, existing.coverImage);
    return updated;
  }

  async removeCover(tenantId: string, id: string) {
    const existing = await this.findCampaign(tenantId, id);
    const campaign = await this.prisma.campaign.update({
      where: { id_tenantId: { id, tenantId } },
      data: { coverImage: null },
      include: { vehicles: { include: { vehicle: true } }, blocks: true },
    });
    await this.deleteCoverAsset(tenantId, id, existing.coverImage);
    return this.toResponse(campaign);
  }

  private async deleteCoverAsset(tenantId: string, id: string, url: string | null) {
    const key = campaignCoverKey(tenantId, id, url);
    if (key) await this.deleteCoverKey(key);
  }

  private async deleteCoverKey(key: string) {
    try {
      await this.storage.delete(key);
    } catch (error) {
      this.logger.warn(`Could not delete campaign image ${key}: ${String(error)}`);
    }
  }

  async findAll(tenantId: string): Promise<CampaignResponseDto[]> {
    const campaigns = await this.prisma.campaign.findMany({
      where: { tenantId },
      include: {
        vehicles: { include: { vehicle: true } },
        blocks: true,
      },
      orderBy: { startAt: 'desc' },
    });
    return Promise.all(campaigns.map(campaign => this.toResponse(campaign)));
  }

  async findOne(tenantId: string, id: string): Promise<CampaignResponseDto> {
    const campaign = await this.findCampaign(tenantId, id);
    return this.toResponse(campaign);
  }

  async create(tenantId: string, dto: CreateCampaignDto): Promise<CampaignResponseDto> {
    this.validateDates(dto.startAt, dto.endAt);
    const slug = await this.generateSlug(dto.name);
    const { vehicleIds, blocks, ...campaignData } = dto;
    const campaign = await this.prisma.campaign.create({
      data: { ...campaignData, tenantId, slug },
      include: {
        vehicles: { include: { vehicle: true } },
        blocks: true,
      },
    });

    // Handle vehicleIds if provided
    if (vehicleIds && vehicleIds.length > 0) {
      await this.prisma.$transaction(
        vehicleIds.map(vehicleId =>
          this.prisma.campaignVehicle.create({
            data: { campaignId: campaign.id, vehicleId, tenantId },
          })
        )
      );
      // Refetch to include vehicles in response
      const updatedCampaign = await this.prisma.campaign.findUnique({
        where: { id: campaign.id },
        include: {
          vehicles: { include: { vehicle: true } },
          blocks: true,
        },
      });
      if (!updatedCampaign) {
        throw new NotFoundException(`Campaign with ID ${campaign.id} not found after update`);
      }
      return this.toResponse(updatedCampaign);
    }

    // Handle blocks if provided
    if (blocks && blocks.length > 0) {
      await this.prisma.$transaction(
        blocks.map((block, index) =>
          this.prisma.campaignBlock.create({
            data: {
              campaignId: campaign.id,
              type: block.type,
              position: block.position ?? index,
              config: block.config,
            },
          })
        )
      );
      // Refetch to include blocks in response
      const updatedCampaign = await this.prisma.campaign.findUnique({
        where: { id: campaign.id },
        include: {
          vehicles: { include: { vehicle: true } },
          blocks: true,
        },
      });
      if (!updatedCampaign) {
        throw new NotFoundException(`Campaign with ID ${campaign.id} not found after update`);
      }
      return this.toResponse(updatedCampaign);
    }

    return this.toResponse(campaign);
  }

  async update(tenantId: string, id: string, dto: UpdateCampaignDto): Promise<CampaignResponseDto> {
    const existing = await this.findCampaign(tenantId, id);
    this.validateDates(dto.startAt ?? existing.startAt, dto.endAt ?? existing.endAt);
    const { vehicleIds, blocks, ...campaignData } = dto;
    const campaign = await this.prisma.campaign.update({
      where: { id_tenantId: { id, tenantId } },
      data: campaignData,
      include: {
        vehicles: { include: { vehicle: true } },
        blocks: true,
      },
    });

    // Handle vehicleIds if provided
    if (vehicleIds !== undefined) {
      // Get current vehicle IDs for this campaign
      const currentVehicleIds = await this.prisma.campaignVehicle.findMany({
        where: { campaignId: campaign.id, tenantId },
        select: { vehicleId: true },
      });
      const currentIdsSet = new Set(currentVehicleIds.map(v => v.vehicleId));
      const newIdsSet = new Set(vehicleIds ?? []);

      // Vehicles to remove: in current but not in new
      const toRemove = currentVehicleIds
        .filter(v => !newIdsSet.has(v.vehicleId))
        .map(v => v.vehicleId);

      // Vehicles to add: in new but not in current
      const toAdd = (vehicleIds ?? []).filter(vid => !currentIdsSet.has(vid));

      // Remove vehicles
      if (toRemove.length > 0) {
        await this.prisma.$transaction(
          toRemove.map(vehicleId =>
            this.prisma.campaignVehicle.deleteMany({
              where: { campaignId: campaign.id, vehicleId, tenantId },
            })
          )
        );
      }

      // Add vehicles
      if (toAdd.length > 0) {
        await this.prisma.$transaction(
          toAdd.map(vehicleId =>
            this.prisma.campaignVehicle.create({
              data: { campaignId: campaign.id, vehicleId, tenantId },
            })
          )
        );
      }

      // Refetch to include vehicles in response
      const updatedCampaign = await this.prisma.campaign.findUnique({
        where: { id: campaign.id },
        include: {
          vehicles: { include: { vehicle: true } },
          blocks: true,
        },
      });
      if (!updatedCampaign) {
        throw new NotFoundException(`Campaign with ID ${campaign.id} not found after update`);
      }
      return this.toResponse(updatedCampaign);
    }

    // Handle blocks if provided
    if (blocks !== undefined) {
      // Delete all existing blocks for this campaign
      await this.prisma.campaignBlock.deleteMany({
        where: { campaignId: campaign.id },
      });

      // Create new blocks if provided
      if (blocks && blocks.length > 0) {
        await this.prisma.$transaction(
          blocks.map((block, index) =>
            this.prisma.campaignBlock.create({
              data: {
                campaignId: campaign.id,
                type: block.type,
                position: block.position ?? index,
                config: block.config,
              },
            })
          )
        );
      }

      // Refetch to include blocks in response
      const updatedCampaign = await this.prisma.campaign.findUnique({
        where: { id: campaign.id },
        include: {
          vehicles: { include: { vehicle: true } },
          blocks: true,
        },
      });
      if (!updatedCampaign) {
        throw new NotFoundException(`Campaign with ID ${campaign.id} not found after update`);
      }
      return this.toResponse(updatedCampaign);
    }

    return this.toResponse(campaign);
  }

  async remove(tenantId: string, id: string): Promise<CampaignResponseDto> {
    const existing = await this.findCampaign(tenantId, id);
    const response = await this.toResponse(existing);
    const campaign = await this.prisma.campaign.delete({
      where: { id_tenantId: { id, tenantId } },
      include: {
        vehicles: { include: { vehicle: true } },
        blocks: true,
      },
    });
    await this.deleteCoverAsset(tenantId, id, campaign.coverImage);
    return response;
  }

  async addVehicle(tenantId: string, campaignId: string, vehicleId: string): Promise<void> {
    await this.findCampaign(tenantId, campaignId);
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, tenantId } });
    if (!vehicle) throw new NotFoundException(`Vehicle with ID ${vehicleId} not found`);
    try {
      await this.prisma.campaignVehicle.create({
        data: { campaignId, vehicleId, tenantId },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Vehicle is already in this campaign');
      }
      throw error;
    }
  }

  async removeVehicle(tenantId: string, campaignId: string, vehicleId: string): Promise<void> {
    await this.findCampaign(tenantId, campaignId);
    await this.prisma.campaignVehicle.delete({
      where: { campaignId_vehicleId: { campaignId, vehicleId } },
    });
  }

  private async findCampaign(tenantId: string, id: string) {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id, tenantId },
      include: {
        vehicles: { include: { vehicle: true } },
        blocks: true,
      },
    });
    if (!campaign) throw new NotFoundException(`Campaign with ID ${id} not found`);
    return campaign;
  }

  private async generateSlug(name: string): Promise<string> {
    const base =
      name
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'campaign';
    let slug = base;
    let suffix = 1;
    while (await this.prisma.campaign.findFirst({ where: { slug } })) {
      suffix += 1;
      slug = `${base}-${suffix}`;
    }
    return slug;
  }

  private validateDates(startAt: Date, endAt: Date): void {
    if (startAt >= endAt) throw new ConflictException('Campaign endAt must be after startAt');
  }

  private async toResponse(campaign: CampaignWithVehiclesAndBlocks): Promise<CampaignResponseDto> {
    return {
      id: campaign.id,
      tenantId: campaign.tenantId,
      name: campaign.name,
      slug: campaign.slug,
      description: campaign.description,
      startAt: campaign.startAt,
      endAt: campaign.endAt,
      status: campaign.status,
      coverImage: await campaignCoverUrl(this.storage, campaign.tenantId, campaign.id, campaign.coverImage),
      createdAt: campaign.createdAt,
      updatedAt: campaign.updatedAt,
      vehicles: campaign.vehicles.map(item => ({
        id: item.vehicle.id,
        publicSlug: item.vehicle.publicSlug,
        brand: item.vehicle.brand,
        model: item.vehicle.model,
        version: item.vehicle.version,
        year: item.vehicle.year,
        mileage: item.vehicle.mileage,
        price: item.vehicle.price,
      })),
      blocks: campaign.blocks.map(block => ({
        id: block.id,
        type: block.type,
        position: block.position,
        config: (block.config as Record<string, any>) ?? {},
      })),
    };
  }
}
