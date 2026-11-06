export interface MerchantLayoutBrandingDto {
  logoUrl: string | null;
  faviconUrl: string | null;
  heroImageUrl: string | null;
  colors: {
    primary: string | null;
    secondary: string | null;
    accent: string | null;
  };
  typography: {
    fontFamily: string | null;
  };
  radius: string | null;
  themeName: string | null;
  tokens: Record<string, unknown>;
}

export interface MerchantStorefrontContentDto {
  heroTitle: string | null;
  heroDescription: string | null;
  inventoryTitle: string | null;
  inventoryDescription: string | null;
  aboutTitle: string | null;
  aboutDescription: string | null;
  contactTitle: string | null;
  contactDescription: string | null;
  vehicleContactNote: string | null;
  financeTitle: string | null;
  financeDisclaimer: string | null;
}

export class MerchantLayoutResponseDto {
  version!: 1;
  storefrontTemplate!: 'showroom' | 'estoque' | 'boutique';
  idSeller!: string;
  slug!: string;
  displayName!: string;
  customDomain!: string | null;
  branding!: MerchantLayoutBrandingDto;
  content!: {
    description: string | null;
    socialLinks: unknown;
    phone: string | null;
    whatsapp: string | null;
    address: unknown;
    storefrontContent: MerchantStorefrontContentDto;
  };
  seo!: unknown;
}
