import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { CampaignResponseDto } from './dto/campaign.response.dto';

type CampaignWithVehicles = Prisma.CampaignGetPayload<{
  include: { vehicles: { include: { vehicle: true } } };
}>;

@Injectable()
export class CampaignsService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string): Promise<CampaignResponseDto[]> {
    const campaigns = await this.prisma.campaign.findMany({
      where: { tenantId },
      include: { vehicles: { include: { vehicle: true } } },
      orderBy: { startAt: 'desc' },
    });
    return campaigns.map(campaign => this.toResponse(campaign));
  }

  async findOne(tenantId: string, id: string): Promise<CampaignResponseDto> {
    const campaign = await this.findCampaign(tenantId, id);
    return this.toResponse(campaign);
  }

  async create(tenantId: string, dto: CreateCampaignDto): Promise<CampaignResponseDto> {
    this.validateDates(dto.startAt, dto.endAt);
    const slug = await this.generateSlug(dto.name);
    const campaign = await this.prisma.campaign.create({
      data: { ...dto, tenantId, slug },
      include: { vehicles: { include: { vehicle: true } } },
    });
    return this.toResponse(campaign);
  }

  async update(tenantId: string, id: string, dto: UpdateCampaignDto): Promise<CampaignResponseDto> {
    const existing = await this.findCampaign(tenantId, id);
    this.validateDates(dto.startAt ?? existing.startAt, dto.endAt ?? existing.endAt);
    const campaign = await this.prisma.campaign.update({
      where: { id_tenantId: { id, tenantId } },
      data: dto,
      include: { vehicles: { include: { vehicle: true } } },
    });
    return this.toResponse(campaign);
  }

  async remove(tenantId: string, id: string): Promise<CampaignResponseDto> {
    await this.findCampaign(tenantId, id);
    const campaign = await this.prisma.campaign.delete({
      where: { id_tenantId: { id, tenantId } },
      include: { vehicles: { include: { vehicle: true } } },
    });
    return this.toResponse(campaign);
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
      include: { vehicles: { include: { vehicle: true } } },
    });
    if (!campaign) throw new NotFoundException(`Campaign with ID ${id} not found`);
    return campaign;
  }

  private async generateSlug(name: string): Promise<string> {
    const base =
      name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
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

  private toResponse(campaign: CampaignWithVehicles): CampaignResponseDto {
    return {
      id: campaign.id,
      tenantId: campaign.tenantId,
      name: campaign.name,
      slug: campaign.slug,
      description: campaign.description,
      startAt: campaign.startAt,
      endAt: campaign.endAt,
      status: campaign.status,
      coverImage: campaign.coverImage,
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
    };
  }
}
