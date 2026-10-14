import { Body, Controller, Get, Headers, Patch, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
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

@ApiTags('tenant-settings')
@Controller()
export class TenantSettingsController {
  constructor(private service: TenantSettingsService) {}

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
