import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { UpdateTenantSettingsDto } from './dto/update-tenant-settings.dto';
import { TenantSettingsResponseDto } from './dto/tenant-settings.response.dto';

@Injectable()
export class TenantSettingsService {
  constructor(private prisma: PrismaService) {}

  async getForTenant(tenantId: string): Promise<TenantSettingsResponseDto> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { settings: true },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return this.toResponse(tenant.slug, tenant.settings);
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
    return this.toResponse(tenant.slug, settings);
  }

  async getPublicByIdentifier(identifier: string): Promise<TenantSettingsResponseDto> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { OR: [{ slug: identifier }, { settings: { customDomain: identifier } }] },
      include: { settings: true },
    });
    if (!tenant) throw new NotFoundException('Tenant branding not found');
    return this.toResponse(tenant.slug, tenant.settings);
  }

  private toResponse(
    slug: string,
    settings: Record<string, unknown> | null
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
      address: settings?.address ?? null,
      description: (settings?.description as string | null) ?? null,
      theme: settings?.theme ?? null,
      seo: settings?.seo ?? null,
    };
  }
}
