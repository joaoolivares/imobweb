import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Patch,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../users/roles.enum';
import { Roles } from '../users/roles.decorator';
import { RolesGuard } from '../users/roles.guard';
import { UpdateTenantSettingsDto } from './dto/update-tenant-settings.dto';
import { TenantSettingsResponseDto } from './dto/tenant-settings.response.dto';
import { MerchantLayoutResponseDto } from './dto/merchant-layout.response.dto';
import { TenantSettingsService } from './tenant-settings.service';

const brandingMimeTypes = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

const brandingUpload = {
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (
    _request: unknown,
    file: Express.Multer.File,
    callback: (error: Error | null, accept: boolean) => void
  ) => {
    if (!brandingMimeTypes.has(file.mimetype)) {
      callback(new BadRequestException('Unsupported image type'), false);
      return;
    }
    callback(null, true);
  },
};

@ApiTags('tenant-settings')
@Controller()
export class TenantSettingsController {
  constructor(private service: TenantSettingsService) {}

  @Delete('tenant')
  @ApiBearerAuth()
  @ApiNoContentResponse()
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  deleteTenant(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.service.deleteTenant(user.tenantId);
  }

  @Get('tenant/settings')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  get(@CurrentUser() user: AuthenticatedUser): Promise<TenantSettingsResponseDto> {
    return this.service.getForTenant(user.tenantId);
  }

  @Patch('tenant/settings')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateTenantSettingsDto
  ): Promise<TenantSettingsResponseDto> {
    return this.service.updateForTenant(user.tenantId, dto);
  }

  @Post('tenant/settings/logo')
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @UseInterceptors(FileInterceptor('file', brandingUpload))
  uploadLogo(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File
  ): Promise<TenantSettingsResponseDto> {
    if (!file) throw new BadRequestException('A valid image file is required');
    return this.service.uploadBrandingAsset(user.tenantId, 'logo', file);
  }

  @Post('tenant/settings/favicon')
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @UseInterceptors(FileInterceptor('file', brandingUpload))
  uploadFavicon(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File
  ): Promise<TenantSettingsResponseDto> {
    if (!file) throw new BadRequestException('A valid image file is required');
    return this.service.uploadBrandingAsset(user.tenantId, 'favicon', file);
  }

  @Delete('tenant/settings/logo')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  removeLogo(@CurrentUser() user: AuthenticatedUser): Promise<TenantSettingsResponseDto> {
    return this.service.removeBrandingAsset(user.tenantId, 'logo');
  }

  @Post('tenant/settings/hero-image')
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @UseInterceptors(FileInterceptor('file', brandingUpload))
  uploadHeroImage(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File
  ): Promise<TenantSettingsResponseDto> {
    if (!file) throw new BadRequestException('A valid image file is required');
    return this.service.uploadBrandingAsset(user.tenantId, 'hero-image', file);
  }

  @Delete('tenant/settings/hero-image')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  removeHeroImage(@CurrentUser() user: AuthenticatedUser): Promise<TenantSettingsResponseDto> {
    return this.service.removeBrandingAsset(user.tenantId, 'hero-image');
  }

  @Delete('tenant/settings/favicon')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  removeFavicon(@CurrentUser() user: AuthenticatedUser): Promise<TenantSettingsResponseDto> {
    return this.service.removeBrandingAsset(user.tenantId, 'favicon');
  }

  @Get('public/tenant-settings/:identifier')
  getPublic(@Param('identifier') identifier: string): Promise<TenantSettingsResponseDto> {
    return this.service.getPublicByIdentifier(identifier);
  }

  @Get('public/merchants/:identifier/layout')
  getLayoutMerchant(@Param('identifier') identifier: string): Promise<MerchantLayoutResponseDto> {
    return this.service.getLayoutMerchant(identifier);
  }

  @Get('public/tenant-settings')
  getPublicByHost(@Headers('host') host?: string): Promise<TenantSettingsResponseDto> {
    return this.service.getPublicByIdentifier((host || '').split(':')[0]);
  }
}
