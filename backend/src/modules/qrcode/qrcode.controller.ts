import { Controller, Get, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../users/roles.enum';
import { Roles } from '../users/roles.decorator';
import { RolesGuard } from '../users/roles.guard';
import { QrCodeResponseDto } from './dto/qrcode.response.dto';
import { QrCodeService } from './qrcode.service';

@ApiTags('qrcode')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class QrCodeController {
  constructor(private qrCodeService: QrCodeService) {}

  @Get('vehicles/:id/qrcode')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  forVehicle(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<QrCodeResponseDto> {
    return this.qrCodeService.forVehicle(user.tenantId, id);
  }

  @Get('campaigns/:id/qrcode')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  forCampaign(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<QrCodeResponseDto> {
    return this.qrCodeService.forCampaign(user.tenantId, id);
  }
}
