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
  Query,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';

import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags, ApiConsumes } from '@nestjs/swagger';
import { AuthenticatedUser } from 'src/common/authenticated-user';
import { CurrentUser } from 'src/common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../users/roles.enum';
import { Roles } from '../users/roles.decorator';
import { RolesGuard } from '../users/roles.guard';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { ListVehiclesDto } from './dto/list-vehicles.dto';
import { PaginatedVehiclesDto, VehicleResponseDto } from './dto/vehicle.response.dto';
import { PublicVehicleResponseDto } from './dto/public-vehicle.response.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { VehiclesService } from './vehicles.service';
import { MediaType } from '@prisma/client';
import { CreateMediaDto } from '../media/dto/create-media.dto';
import { MediaService } from '../media/media.service';

@ApiTags('vehicles')
@ApiBearerAuth()
@Controller('vehicles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class VehiclesController {
  constructor(
    private vehiclesService: VehiclesService,
    private mediaService: MediaService
  ) {}

  @Get()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListVehiclesDto
  ): Promise<PaginatedVehiclesDto> {
    return this.vehiclesService.findAll(user.tenantId, query);
  }

  @Get('brands')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  getBrands(): string[] {
    return this.vehiclesService.getVehicleBrands();
  }

  @Get('brands/:brand/models')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  getModels(@Param('brand') brand: string): string[] {
    return this.vehiclesService.getVehicleModels(decodeURIComponent(brand));
  }

  @Get(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<VehicleResponseDto> {
    return this.vehiclesService.findOne(user.tenantId, id);
  }

  @Post()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  @UseInterceptors(FilesInterceptor('files', 10, {
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_request, file, callback) => {
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)) {
        callback(new BadRequestException('Only image files are supported'), false);
        return;
      }
      callback(null, true);
    },
  }))
  @ApiConsumes('application/json', 'multipart/form-data')
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() createVehicleDto: CreateVehicleDto,
    @UploadedFiles() files?: Array<Express.Multer.File>
  ): Promise<VehicleResponseDto> {
    const vehicle = await this.vehiclesService.create(user.tenantId, createVehicleDto);
    if (!files?.length) return vehicle;

    try {
      const media = await this.mediaService.uploadMany(user.tenantId, vehicle.id, files, {
        type: MediaType.PHOTO,
        position: 0,
      } as CreateMediaDto);
      return { ...vehicle, mediaUrls: media.map(item => item.url) };
    } catch (error) {
      await this.vehiclesService.remove(user.tenantId, vehicle.id);
      throw error;
    }
  }

  @Patch(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateVehicleDto: UpdateVehicleDto
  ): Promise<VehicleResponseDto> {
    return this.vehiclesService.update(user.tenantId, id, updateVehicleDto);
  }

  @Delete(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<VehicleResponseDto> {
    return this.vehiclesService.remove(user.tenantId, id);
  }

  // AI analysis placeholder
  @Post(':id/analyze')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  async analyzeMedia(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() _body: { mediaIds: string[] }
  ) {
    await this.vehiclesService.ensureExists(user.tenantId, id);
    // Mock AI analysis: return hardcoded suggestions with confidence
    const suggestions = {
      brand: { value: 'Toyota', confidence: 98 },
      model: { value: 'Corolla', confidence: 96 },
      version: { value: 'XEi', confidence: 90 },
      year: { value: 2020, confidence: 85 },
      modelYear: { value: 2020, confidence: 85 },
      mileage: { value: 45000, confidence: 80 },
      color: { value: 'Prata', confidence: 92 },
      fuelType: { value: 'FLEX', confidence: 88 },
      transmission: { value: 'AUTOMATIC', confidence: 90 },
      doors: { value: 4, confidence: 95 },
      price: { value: 8500000, confidence: 75 }, // in cents
      description: { value: 'Excelente estado, baixo consumo, ideal para cidade.', confidence: 70 },
      status: { value: 'AVAILABLE', confidence: 99 },
    };
    return { suggestions };
  }

  // Apply AI suggestions
  @Post(':id/apply-ai')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  async applyAi(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Partial<VehicleResponseDto>
  ) {
    await this.vehiclesService.ensureExists(user.tenantId, id);
    // Remove fields that should not be updated directly (like id, publicSlug, tenantId, timestamps)
    const updateData = { ...body };
    delete updateData.id;
    delete updateData.publicSlug;
    delete updateData.tenantId;
    delete updateData.createdAt;
    delete updateData.updatedAt;
    // mediaUrls is not a column; ignore
    delete updateData.mediaUrls;
    // Use update method via service
    return this.vehiclesService.update(user.tenantId, id, updateData as UpdateVehicleDto);
  }
  @UseGuards()
  @Get('slug/:slug')
  async findBySlug(
    @Param('slug') slug: string,
    @Query('trackView') trackView?: string
  ): Promise<PublicVehicleResponseDto> {
    const vehicle = await this.vehiclesService.findOneBySlug(slug, trackView === 'true');
    const vehicleResponse = await this.vehiclesService.toVehicleResponse(vehicle);
    const {
      tenantId,
      licensePlate,
      renavam,
      chassis,
      createdAt,
      updatedAt,
      ...publicVehicleResponse
    } = vehicleResponse;
    return publicVehicleResponse;
  }
}
