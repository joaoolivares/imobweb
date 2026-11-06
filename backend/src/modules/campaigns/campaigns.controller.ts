import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../users/roles.enum';
import { Roles } from '../users/roles.decorator';
import { RolesGuard } from '../users/roles.guard';
import { AddCampaignVehicleDto } from './dto/add-campaign-vehicle.dto';
import { CampaignResponseDto } from './dto/campaign.response.dto';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { CampaignsService } from './campaigns.service';

@ApiTags('campaigns')
@ApiBearerAuth()
@Controller('campaigns')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CampaignsController {
  constructor(private campaignsService: CampaignsService) {}

  @Get()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  findAll(@CurrentUser() user: AuthenticatedUser): Promise<CampaignResponseDto[]> {
    return this.campaignsService.findAll(user.tenantId);
  }

  @Get(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.campaignsService.findOne(user.tenantId, id);
  }

  @Post()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateCampaignDto) {
    return this.campaignsService.create(user.tenantId, dto);
  }

  @Patch(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCampaignDto
  ) {
    return this.campaignsService.update(user.tenantId, id, dto);
  }

  @Delete(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.campaignsService.remove(user.tenantId, id);
  }

  @Post(':id/cover')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (_request, file, callback) => {
      if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.mimetype)) {
        return callback(new BadRequestException('Unsupported image type'), false);
      }
      callback(null, true);
    },
  }))
  uploadCover(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File
  ) {
    if (!file) throw new BadRequestException('A valid image file is required');
    return this.campaignsService.uploadCover(user.tenantId, id, file);
  }

  @Delete(':id/cover')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  removeCover(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.campaignsService.removeCover(user.tenantId, id);
  }

  @Post(':id/vehicles')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  addVehicle(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddCampaignVehicleDto
  ): Promise<void> {
    return this.campaignsService.addVehicle(user.tenantId, id, dto.vehicleId);
  }

  @Delete(':id/vehicles/:vehicleId')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  removeVehicle(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string
  ): Promise<void> {
    return this.campaignsService.removeVehicle(user.tenantId, id, vehicleId);
  }
}
