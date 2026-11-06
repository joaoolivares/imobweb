import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../users/roles.enum';
import { Roles } from '../users/roles.decorator';
import { RolesGuard } from '../users/roles.guard';
import { LeadsService } from '../leads/leads.service';
import { CreateLeadDto, UpdateLeadDto } from '../leads/leads.dto';
import { CreateSaleDto } from './dashboard.dto';
import { DashboardService, SalesChartRange } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly leadsService: LeadsService
  ) {}

  @Get('overview')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  getOverview(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboardService.getOverview(user.tenantId);
  }

  @Get('featured-vehicles')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  getFeaturedVehicles(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboardService.getFeaturedVehicles(user.tenantId);
  }

  @Get('sales-history')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  getSalesHistory(@CurrentUser() user: AuthenticatedUser, @Query('range') range?: string) {
    const supportedRanges: SalesChartRange[] = ['daily', 'weekly', 'monthly', 'quarterly'];
    const selectedRange = supportedRanges.includes(range as SalesChartRange) ? range as SalesChartRange : 'weekly';
    return this.dashboardService.getSalesHistory(user.tenantId, selectedRange);
  }

  @Get('leads')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  listLeads(
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit') limit?: string,
    @Query('includeClosed') includeClosed?: string
  ) {
    const parsedLimit = Number(limit);
    const pageSize = Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(Math.floor(parsedLimit), 100)
      : undefined;
    return this.leadsService.listRecent(user.tenantId, pageSize, includeClosed === 'true');
  }

  @Post('leads')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  createLead(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateLeadDto) {
    return this.leadsService.create(user.tenantId, dto);
  }

  @Patch('leads/:id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  updateLead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLeadDto
  ) {
    return this.leadsService.update(user, id, dto);
  }

  @Post('sales')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  recordSale(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateSaleDto) {
    return this.dashboardService.recordSale(user.tenantId, dto);
  }
}