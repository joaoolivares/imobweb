export class TenantSettingsResponseDto {
  tenantSlug!: string;
  displayName!: string | null;
  logoUrl!: string | null;
  faviconUrl!: string | null;
  primaryColor!: string | null;
  secondaryColor!: string | null;
  accentColor!: string | null;
  customDomain!: string | null;
  socialLinks!: unknown;
  phone!: string | null;
  whatsapp!: string | null;
  address!: unknown;
  description!: string | null;
  theme!: unknown;
  seo!: unknown;
}
