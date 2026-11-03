import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QrCodeTarget } from '@prisma/client';
import QRCode from 'qrcode';
import { PrismaService } from '../../database/prisma.service';
import { QrCodeResponseDto } from './dto/qrcode.response.dto';

@Injectable()
export class QrCodeService {
  private readonly publicAppUrl: string;
  private readonly storefrontUrl: string;

  constructor(
    private prisma: PrismaService,
    config: ConfigService
  ) {
    this.publicAppUrl = (config.get<string>('PUBLIC_APP_URL') || 'http://localhost:3000').replace(
      /\/$/,
      ''
    );
    this.storefrontUrl = (config.get<string>('STOREFRONT_PUBLIC_URL') || '').replace(/\/$/, '');
  }

  async forVehicle(tenantId: string, vehicleId: string): Promise<QrCodeResponseDto> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, tenantId, status: 'AVAILABLE' },
    });
    if (!vehicle) throw new NotFoundException('Available vehicle not found');

    return this.generate({
      tenantId,
      targetType: QrCodeTarget.VEHICLE,
      vehicleId,
      url: await this.vehicleUrl(tenantId, vehicle.publicSlug),
    });
  }

  // Points to the tenant's storefront (custom domain, or the storefront preview by slug).
  private async vehicleUrl(tenantId: string, vehicleSlug: string): Promise<string> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });
    const customDomain = tenant?.settings?.customDomain?.trim();
    if (customDomain) {
      const base = /^https?:\/\//i.test(customDomain) ? customDomain : `https://${customDomain}`;
      return `${base.replace(/\/$/, '')}/veiculos/${vehicleSlug}`;
    }
    if (tenant && this.storefrontUrl) {
      return `${this.storefrontUrl}/preview/${encodeURIComponent(tenant.slug)}/veiculos/${vehicleSlug}`;
    }
    return `${this.publicAppUrl}/public/vehicles/${vehicleSlug}`;
  }

  async forCampaign(tenantId: string, campaignId: string): Promise<QrCodeResponseDto> {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id: campaignId, tenantId, status: 'PUBLISHED' },
    });
    if (!campaign) throw new NotFoundException('Published campaign not found');

    return this.generate({
      tenantId,
      targetType: QrCodeTarget.CAMPAIGN,
      campaignId,
      url: `${this.publicAppUrl}/public/campaigns/${campaign.slug}`,
    });
  }

  private async generate(input: {
    tenantId: string;
    targetType: QrCodeTarget;
    vehicleId?: string;
    campaignId?: string;
    url: string;
  }): Promise<QrCodeResponseDto> {
    const qrCode = input.vehicleId
      ? await this.prisma.qrCode.upsert({
          where: { vehicleId: input.vehicleId },
          create: {
            tenantId: input.tenantId,
            vehicleId: input.vehicleId,
            code: input.url,
            targetType: input.targetType,
          },
          update: { code: input.url, targetType: input.targetType, tenantId: input.tenantId },
        })
      : await this.prisma.qrCode.upsert({
          where: { campaignId: input.campaignId },
          create: {
            tenantId: input.tenantId,
            campaignId: input.campaignId,
            code: input.url,
            targetType: input.targetType,
          },
          update: { code: input.url, targetType: input.targetType, tenantId: input.tenantId },
        });

    return {
      id: qrCode.id,
      targetType: qrCode.targetType,
      url: qrCode.code,
      imageDataUrl: await QRCode.toDataURL(qrCode.code),
      createdAt: qrCode.createdAt,
      updatedAt: qrCode.updatedAt,
    };
  }
}
