import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { UpdateTenantSettingsDto } from './dto/update-tenant-settings.dto';
import { TenantSettingsResponseDto } from './dto/tenant-settings.response.dto';
import {
  MerchantLayoutResponseDto,
  MerchantStorefrontContentDto,
} from './dto/merchant-layout.response.dto';

function mapStorefrontContent(value: unknown): MerchantStorefrontContentDto {
  const content =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const read = (key: string, maxLength: number): string | null => {
    const text = content[key];
    return typeof text === 'string' && text.trim() ? text.trim().slice(0, maxLength) : null;
  };

  return {
    heroTitle: read('heroTitle', 100),
    heroDescription: read('heroDescription', 400),
    inventoryTitle: read('inventoryTitle', 100),
    inventoryDescription: read('inventoryDescription', 300),
    aboutTitle: read('aboutTitle', 120),
    aboutDescription: read('aboutDescription', 1000),
    contactTitle: read('contactTitle', 100),
    contactDescription: read('contactDescription', 400),
    vehicleContactNote: read('vehicleContactNote', 300),
    financeTitle: read('financeTitle', 100),
    financeDisclaimer: read('financeDisclaimer', 300),
  };
}

@Injectable()
export class TenantSettingsService {
  constructor(private prisma: PrismaService) {}

  async getForTenant(tenantId: string): Promise<TenantSettingsResponseDto> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return this.toResponse(tenant.slug, tenant.settings, true);
  }

  async updateForTenant(
    tenantId: string,
    dto: UpdateTenantSettingsDto
  ): Promise<TenantSettingsResponseDto> {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    const data = dto as unknown as Omit<Prisma.TenantSettingsUncheckedCreateInput, 'tenantId'>;
    const settings = await this.prisma.tenantSettings.upsert({
      where: { tenantId },
      create: { tenantId, ...data },
      update: data,
    });
    return this.toResponse(tenant.slug, settings, true);
  }

  async getPublicByIdentifier(identifier: string): Promise<TenantSettingsResponseDto> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { OR: [{ slug: identifier }, { settings: { customDomain: identifier } }] },
      include: { settings: true },
    });
    if (!tenant) throw new NotFoundException('Tenant branding not found');
    return this.toResponse(tenant.slug, tenant.settings);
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
    const allowedThemeNames = ['autocarro', 'modern', 'premium', 'sport'];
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
    const tokens = { version: 1, themeName, fontFamily, radius };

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

  private toResponse(
    slug: string,
    settings: Record<string, unknown> | null,
    includePrivateEmail = false
  ): TenantSettingsResponseDto {
    return {
      tenantSlug: slug,
      displayName: (settings?.displayName as string | null) ?? null,
      logoUrl: (settings?.logoUrl as string | null) ?? null,
      faviconUrl: (settings?.faviconUrl as string | null) ?? null,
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
