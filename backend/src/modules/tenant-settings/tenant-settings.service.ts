import { randomUUID } from 'crypto';
import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { basename, join } from 'node:path';
import { unlink } from 'node:fs/promises';
import { STORAGE_PROVIDER, StorageProvider } from '../media/storage-provider';
import { Prisma } from '@prisma/client';
import { sanitizeRichText } from '../../common/sanitize-rich-text';
import { PrismaService } from '../../database/prisma.service';
import { UpdateTenantSettingsDto } from './dto/update-tenant-settings.dto';
import { TenantSettingsResponseDto } from './dto/tenant-settings.response.dto';
import {
  MerchantLayoutResponseDto,
  MerchantStorefrontContentDto,
} from './dto/merchant-layout.response.dto';
import { campaignCoverKey } from '../campaigns/campaign-cover';

function mapStorefrontContent(value: unknown): MerchantStorefrontContentDto {
  const content =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const read = (key: string, maxLength: number): string | null => {
    const text = content[key];
    if (typeof text !== 'string' || !text.trim()) return null;
    const clean = sanitizeRichText(text);
    return clean && clean.length <= maxLength ? clean : null;
  };

  return {
    heroTitle: read('heroTitle', 800),
    heroDescription: read('heroDescription', 3200),
    inventoryTitle: read('inventoryTitle', 800),
    inventoryDescription: read('inventoryDescription', 2400),
    aboutTitle: read('aboutTitle', 960),
    aboutDescription: read('aboutDescription', 8000),
    contactTitle: read('contactTitle', 800),
    contactDescription: read('contactDescription', 3200),
    vehicleContactNote: read('vehicleContactNote', 2400),
    financeTitle: read('financeTitle', 800),
    financeDisclaimer: read('financeDisclaimer', 2400),
  };
}

function sanitizeStorefrontContent(content: object): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(content)) {
    if (typeof value === 'string') result[key] = sanitizeRichText(value);
  }
  return result;
}

@Injectable()
export class TenantSettingsService {
  private readonly logger = new Logger(TenantSettingsService.name);
  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider
  ) {}

  async getForTenant(tenantId: string): Promise<TenantSettingsResponseDto> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return this.toResponse(tenant.id, tenant.slug, tenant.settings, true);
  }

  async updateForTenant(
    tenantId: string,
    dto: UpdateTenantSettingsDto
  ): Promise<TenantSettingsResponseDto> {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    const data = {
      ...dto,
      ...(dto.storefrontContent && { storefrontContent: sanitizeStorefrontContent(dto.storefrontContent) }),
    } as unknown as Omit<Prisma.TenantSettingsUncheckedCreateInput, 'tenantId'>;
    const settings = await this.prisma.tenantSettings.upsert({
      where: { tenantId },
      create: { tenantId, ...data },
      update: data,
    });
    return this.toResponse(tenant.id, tenant.slug, settings, true);
  }

  async uploadBrandingAsset(
    tenantId: string,
    kind: 'logo' | 'favicon' | 'hero-image',
    file: { buffer: Buffer; mimetype: string }
  ): Promise<TenantSettingsResponseDto> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    const extensions: Record<string, string> = {
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'image/svg+xml': 'svg',
      'image/x-icon': 'ico',
      'image/vnd.microsoft.icon': 'ico',
    };
    const extension = extensions[file.mimetype];
    if (!extension) throw new BadRequestException('Unsupported image type');

    const field = kind === 'logo' ? 'logoUrl' : kind === 'favicon' ? 'faviconUrl' : 'heroImageUrl';
    const prefix = `tenants/${tenantId}/branding/`;
    const uploaded = await this.storage.upload({
      key: `${prefix}${kind}-${randomUUID()}.${extension}`,
      body: file.buffer,
      contentType: file.mimetype,
    });

    let settings;
    try {
      settings = await this.prisma.tenantSettings.upsert({
        where: { tenantId },
        create: { tenantId, [field]: uploaded.url },
        update: { [field]: uploaded.url },
      });
    } catch (error) {
      await this.deleteStoredAsset(tenantId, uploaded.url);
      throw error;
    }

    await this.deleteStoredAsset(tenantId, tenant.settings?.[field]);

    return this.toResponse(tenant.id, tenant.slug, settings, true);
  }

  async removeBrandingAsset(
    tenantId: string,
    kind: 'logo' | 'favicon' | 'hero-image'
  ): Promise<TenantSettingsResponseDto> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    const field = kind === 'logo' ? 'logoUrl' : kind === 'favicon' ? 'faviconUrl' : 'heroImageUrl';
    const settings = await this.prisma.tenantSettings.upsert({
      where: { tenantId },
      create: { tenantId },
      update: { [field]: null },
    });
    await this.deleteStoredAsset(tenantId, tenant.settings?.[field]);
    return this.toResponse(tenant.id, tenant.slug, settings, true);
  }

  async deleteTenant(tenantId: string): Promise<void> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    const media = await this.prisma.vehicleMedia.findMany({
      where: { tenantId },
      select: { storageKey: true },
    });
    const campaigns = await this.prisma.campaign.findMany({
      where: { tenantId },
      select: { id: true, coverImage: true },
    });
    const storageKeys = new Set(
      [
        ...media.map(item => item.storageKey),
        ...campaigns.map(campaign => campaignCoverKey(tenantId, campaign.id, campaign.coverImage)),
        this.getBrandingStorageKey(tenantId, tenant.settings?.logoUrl),
        this.getBrandingStorageKey(tenantId, tenant.settings?.faviconUrl),
        this.getBrandingStorageKey(tenantId, tenant.settings?.heroImageUrl),
      ].filter((key): key is string => key !== null)
    );

    for (const key of storageKeys) {
      await this.deleteTenantAsset(tenantId, key);
    }

    await this.prisma.$transaction(async tx => {
      const users = await tx.user.findMany({
        where: { tenantId },
        select: { id: true },
      });

      for (const user of users) {
        const otherMemberships = await tx.tenantMembership.findMany({
          where: { userId: user.id, tenantId: { not: tenantId } },
          orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
          select: { tenantId: true, role: true },
        });
        const replacement = otherMemberships[0];
        if (replacement) {
          await tx.user.update({
            where: { id: user.id },
            data: { tenantId: replacement.tenantId, role: replacement.role },
          });
        } else {
          await tx.user.delete({ where: { id: user.id } });
        }
      }

      await tx.qrCode.deleteMany({ where: { tenantId } });
      await tx.vehicleSale.deleteMany({ where: { tenantId } });
      await tx.vehicleMedia.deleteMany({ where: { tenantId } });
      await tx.vehicleAiSuggestion.deleteMany({ where: { tenantId } });
      await tx.campaign.deleteMany({ where: { tenantId } });
      await tx.vehicle.deleteMany({ where: { tenantId } });
      await tx.tenant.delete({ where: { id: tenantId } });
    });
  }

  private getBrandingStorageKey(tenantId: string, url: unknown): string | null {
    const prefix = `tenants/${tenantId}/branding/`;
    const index = typeof url === 'string' ? url.indexOf(prefix) : -1;
    if (index < 0) return null;
    return decodeURIComponent((url as string).slice(index).split('?')[0]);
  }

  private async deleteTenantAsset(tenantId: string, key: string): Promise<void> {
    if (key.startsWith('tenants/')) {
      if (!key.startsWith(`tenants/${tenantId}/`)) {
        throw new Error('Tenant media key does not belong to the tenant being deleted');
      }
      await this.storage.delete(key);
      return;
    }

    if (basename(key) !== key) {
      throw new Error('Unsupported tenant media key');
    }
    try {
      await unlink(join(process.cwd(), 'uploads', 'vehicles', key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  private async deleteStoredAsset(tenantId: string, url: unknown): Promise<void> {
    const prefix = `tenants/${tenantId}/branding/`;
    const index = typeof url === 'string' ? url.indexOf(prefix) : -1;
    if (index < 0) return;
    const key = decodeURIComponent((url as string).slice(index).split('?')[0]);
    try {
      await this.storage.delete(key);
    } catch (error) {
      this.logger.warn(`Could not delete branding image ${key}: ${String(error)}`);
    }
  }

  async getPublicByIdentifier(identifier: string): Promise<TenantSettingsResponseDto> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { OR: [{ slug: identifier }, { settings: { customDomain: identifier } }] },
      include: { settings: true },
    });
    if (!tenant) throw new NotFoundException('Tenant branding not found');
    return this.toResponse(tenant.id, tenant.slug, tenant.settings);
  }

  async getLayoutMerchant(identifier: string): Promise<MerchantLayoutResponseDto> {
    const normalizedIdentifier = identifier.trim().toLowerCase();
    const tenant = await this.prisma.tenant.findFirst({
      where: {
        OR: [{ slug: normalizedIdentifier }, { settings: { customDomain: normalizedIdentifier } }],
      },
      include: { settings: true },
    });
    if (!tenant) throw new NotFoundException('Merchant layout not found');

    const settings = tenant.settings;
    const storedTheme =
      settings?.theme && typeof settings.theme === 'object' && !Array.isArray(settings.theme)
        ? (settings.theme as Record<string, unknown>)
        : {};
    const allowedThemeNames = ['autocarro', 'modern', 'premium', 'sport', 'onyx'];
    const allowedStorefrontTemplates = ['showroom', 'estoque', 'boutique'] as const;
    const allowedFonts = [
      'Plus Jakarta Sans',
      'Space Grotesk',
      'Inter',
      'Roboto',
      'Open Sans',
      'Lato',
      'Nunito',
      'Poppins',
    ];
    const themeName =
      typeof storedTheme.themeName === 'string' && allowedThemeNames.includes(storedTheme.themeName)
        ? storedTheme.themeName
        : null;
    const storefrontTemplate =
      typeof storedTheme.storefrontTemplate === 'string' &&
      allowedStorefrontTemplates.includes(
        storedTheme.storefrontTemplate as (typeof allowedStorefrontTemplates)[number]
      )
        ? (storedTheme.storefrontTemplate as (typeof allowedStorefrontTemplates)[number])
        : 'showroom';
    const fontFamily =
      typeof storedTheme.fontFamily === 'string' && allowedFonts.includes(storedTheme.fontFamily)
        ? storedTheme.fontFamily
        : null;
    const radius =
      typeof storedTheme.radius === 'string' &&
      /^\d{1,2}(?:\.\d+)?(?:px|rem)$/.test(storedTheme.radius)
        ? storedTheme.radius
        : null;
    const tokens = {
      version: 1,
      themeName,
      fontFamily,
      radius,
      logoUrl: settings?.logoUrl ?? null,
      faviconUrl: settings?.faviconUrl ?? null,
    };

    return {
      version: 1,
      storefrontTemplate,
      idSeller: tenant.id,
      slug: tenant.slug,
      displayName: settings?.displayName ?? tenant.name,
      customDomain: settings?.customDomain ?? null,
      branding: {
        logoUrl: settings?.logoUrl ?? null,
        faviconUrl: settings?.faviconUrl ?? null,
        heroImageUrl: await this.heroImageUrl(tenant.id, settings?.heroImageUrl),
        colors: {
          primary: settings?.primaryColor ?? null,
          secondary: settings?.secondaryColor ?? null,
          accent: settings?.accentColor ?? null,
        },
        typography: {
          fontFamily,
        },
        radius,
        themeName,
        tokens,
      },
      content: {
        description: settings?.description ?? null,
        socialLinks: settings?.socialLinks ?? null,
        phone: settings?.phone ?? null,
        whatsapp: settings?.whatsapp ?? null,
        address: settings?.address ?? null,
        storefrontContent: mapStorefrontContent(settings?.storefrontContent),
      },
      seo: settings?.seo ?? null,
    };
  }

  private async heroImageUrl(tenantId: string, url: unknown): Promise<string | null> {
    const key = this.getBrandingStorageKey(tenantId, url);
    return key ? this.storage.getUrl(key) : typeof url === 'string' ? url : null;
  }

  private async toResponse(
    tenantId: string,
    slug: string,
    settings: Record<string, unknown> | null,
    includePrivateEmail = false
  ): Promise<TenantSettingsResponseDto> {
    return {
      tenantSlug: slug,
      displayName: (settings?.displayName as string | null) ?? null,
      logoUrl: (settings?.logoUrl as string | null) ?? null,
      faviconUrl: (settings?.faviconUrl as string | null) ?? null,
      heroImageUrl: await this.heroImageUrl(tenantId, settings?.heroImageUrl),
      primaryColor: (settings?.primaryColor as string | null) ?? null,
      secondaryColor: (settings?.secondaryColor as string | null) ?? null,
      accentColor: (settings?.accentColor as string | null) ?? null,
      customDomain: (settings?.customDomain as string | null) ?? null,
      socialLinks: settings?.socialLinks ?? null,
      phone: (settings?.phone as string | null) ?? null,
      whatsapp: (settings?.whatsapp as string | null) ?? null,
      contactEmail: includePrivateEmail
        ? ((settings?.contactEmail as string | null) ?? null)
        : null,
      address: settings?.address ?? null,
      description: (settings?.description as string | null) ?? null,
      storefrontContent: mapStorefrontContent(settings?.storefrontContent),
      theme: settings?.theme ?? null,
      seo: settings?.seo ?? null,
    };
  }
}
