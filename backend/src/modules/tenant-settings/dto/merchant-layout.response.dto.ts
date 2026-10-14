export interface MerchantLayoutBrandingDto {
  logoUrl: string | null;
  faviconUrl: string | null;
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

export class MerchantLayoutResponseDto {
  version!: 1;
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
  };
  seo!: unknown;
}