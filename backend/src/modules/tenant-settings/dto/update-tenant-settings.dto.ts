import { Type } from 'class-transformer';
import { IsEmail, IsObject, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { ValidateNested } from 'class-validator';

export class StorefrontContentDto {
  @IsString()
  @IsOptional()
  @MaxLength(800)
  heroTitle?: string;

  @IsString()
  @IsOptional()
  @MaxLength(3200)
  heroDescription?: string;

  @IsString()
  @IsOptional()
  @MaxLength(800)
  inventoryTitle?: string;

  @IsString()
  @IsOptional()
  @MaxLength(2400)
  inventoryDescription?: string;

  @IsString()
  @IsOptional()
  @MaxLength(960)
  aboutTitle?: string;

  @IsString()
  @IsOptional()
  @MaxLength(8000)
  aboutDescription?: string;

  @IsString()
  @IsOptional()
  @MaxLength(800)
  contactTitle?: string;

  @IsString()
  @IsOptional()
  @MaxLength(3200)
  contactDescription?: string;

  @IsString()
  @IsOptional()
  @MaxLength(2400)
  vehicleContactNote?: string;

  @IsString()
  @IsOptional()
  @MaxLength(800)
  financeTitle?: string;

  @IsString()
  @IsOptional()
  @MaxLength(2400)
  financeDisclaimer?: string;
}

export class UpdateTenantSettingsDto {
  @IsString()
  @IsOptional()
  @MaxLength(120)
  displayName?: string;

  @IsString()
  @IsOptional()
  logoUrl?: string;

  @IsString()
  @IsOptional()
  faviconUrl?: string;

  @IsString()
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  primaryColor?: string;

  @IsString()
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  secondaryColor?: string;

  @IsString()
  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  accentColor?: string;

  @IsString()
  @IsOptional()
  customDomain?: string;

  @IsObject()
  @IsOptional()
  socialLinks?: Record<string, string>;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  whatsapp?: string;

  @IsEmail()
  @IsOptional()
  @MaxLength(254)
  contactEmail?: string;

  @IsObject()
  @IsOptional()
  address?: Record<string, string>;

  @IsString()
  @IsOptional()
  description?: string;

  @IsObject()
  @IsOptional()
  @ValidateNested()
  @Type(() => StorefrontContentDto)
  storefrontContent?: StorefrontContentDto;

  @IsObject()
  @IsOptional()
  theme?: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  seo?: Record<string, unknown>;
}
