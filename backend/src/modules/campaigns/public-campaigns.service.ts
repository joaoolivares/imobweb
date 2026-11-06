import { Injectable, NotFoundException } from '@nestjs/common';
import { CampaignStatus, MediaType } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageProvider, STORAGE_PROVIDER } from '../media/storage-provider';
import { Inject } from '@nestjs/common';
import { PublicCampaignResponseDto } from './dto/public-campaign.response.dto';
import { campaignCoverUrl } from './campaign-cover';

@Injectable()
export class PublicCampaignsService {
  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider
  ) {}

  async findBySlug(slug: string): Promise<PublicCampaignResponseDto> {
    const campaign = await this.prisma.campaign.findFirst({
      where: { slug, status: CampaignStatus.PUBLISHED },
      include: {
        blocks: { orderBy: { position: 'asc' } },
        vehicles: {
          where: { vehicle: { status: 'AVAILABLE' } },
          include: {
            vehicle: {
              include: {
                media: {
                  where: { type: { not: MediaType.DOCUMENT } },
                  orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
                },
              },
            },
          },
        },
      },
    });
    if (!campaign) throw new NotFoundException('Public campaign not found');

    return {
      slug: campaign.slug,
      name: campaign.name,
      description: campaign.description,
      startAt: campaign.startAt,
      endAt: campaign.endAt,
      status: campaign.status,
      coverImage: await campaignCoverUrl(this.storage, campaign.tenantId, campaign.id, campaign.coverImage),
      blocks: campaign.blocks.map(block => ({
        type: block.type,
        position: block.position,
        config: block.config,
      })),
      vehicles: await Promise.all(
        campaign.vehicles.map(async ({ vehicle }) => ({
          slug: vehicle.publicSlug,
          brand: vehicle.brand,
          model: vehicle.model,
          version: vehicle.version,
          year: vehicle.year,
          mileage: vehicle.mileage,
          price: vehicle.price,
          photos: await Promise.all(
            vehicle.media.map(async media => ({
              type: media.type,
              url: await this.storage.getUrl(media.storageKey),
              position: media.position,
            }))
          ),
        }))
      ),
    };
  }
}
