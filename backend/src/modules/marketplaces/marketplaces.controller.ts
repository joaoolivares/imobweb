import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../users/roles.enum';
import { Roles } from '../users/roles.decorator';
import { RolesGuard } from '../users/roles.guard';
import { CreateMarketplaceConnectionDto } from './dto/create-marketplace-connection.dto';
import {
  MarketplaceConnectionResponseDto,
  MarketplacePublicationResponseDto,
} from './dto/marketplace.response.dto';
import { Marketplace } from '@prisma/client';
import { MarketplacesService } from './marketplaces.service';

@ApiTags('marketplaces')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class MarketplacesController {
  constructor(private marketplacesService: MarketplacesService) {}

  @Get('marketplace-connections')
  @Roles(Role.OWNER, Role.ADMIN)
  listConnections(
    @CurrentUser() user: AuthenticatedUser
  ): Promise<MarketplaceConnectionResponseDto[]> {
    return this.marketplacesService.listConnections(user.tenantId);
  }

  @Post('marketplace-connections')
  @Roles(Role.OWNER, Role.ADMIN)
  saveConnection(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMarketplaceConnectionDto
  ): Promise<MarketplaceConnectionResponseDto> {
    return this.marketplacesService.saveConnection(user.tenantId, dto);
  }

  @Get('marketplace-publications')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  listPublications(
    @CurrentUser() user: AuthenticatedUser
  ): Promise<MarketplacePublicationResponseDto[]> {
    return this.marketplacesService.listPublications(user.tenantId);
  }

  @Delete('marketplace-connections/:marketplace')
  @Roles(Role.OWNER, Role.ADMIN)
  removeConnection(
    @CurrentUser() user: AuthenticatedUser,
    @Param('marketplace') marketplace: Marketplace
  ): Promise<void> {
    return this.marketplacesService.removeConnection(user.tenantId, marketplace);
  }

  @Post('vehicles/:vehicleId/marketplaces/:marketplace/publish')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  publish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('marketplace') marketplace: Marketplace
  ): Promise<MarketplacePublicationResponseDto> {
    return this.marketplacesService.publish(user.tenantId, vehicleId, marketplace);
  }

  @Patch('vehicles/:vehicleId/marketplaces/:marketplace')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('marketplace') marketplace: Marketplace
  ): Promise<MarketplacePublicationResponseDto> {
    return this.marketplacesService.update(user.tenantId, vehicleId, marketplace);
  }

  @Delete('vehicles/:vehicleId/marketplaces/:marketplace')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('marketplace') marketplace: Marketplace
  ): Promise<MarketplacePublicationResponseDto> {
    return this.marketplacesService.remove(user.tenantId, vehicleId, marketplace);
  }

  @Get('vehicles/:vehicleId/marketplaces/:marketplace/status')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  status(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('marketplace') marketplace: Marketplace
  ): Promise<MarketplacePublicationResponseDto> {
    return this.marketplacesService.status(user.tenantId, vehicleId, marketplace);
  }
}
