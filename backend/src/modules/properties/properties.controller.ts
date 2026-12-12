import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../users/roles.enum';
import { Roles } from '../users/roles.decorator';
import { RolesGuard } from '../users/roles.guard';
import { MediaService } from '../media/media.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { ListPropertiesDto } from './dto/list-properties.dto';
import { PaginatedPropertiesDto, PropertyResponseDto } from './dto/property.response.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { PropertiesService } from './properties.service';

@ApiTags('properties')
@ApiBearerAuth()
@Controller('properties')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PropertiesController {
  constructor(
    private readonly propertiesService: PropertiesService,
    private readonly mediaService: MediaService
  ) {}

  @Get()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPropertiesDto
  ): Promise<PaginatedPropertiesDto> {
    return this.propertiesService.findAll(user.tenantId, query);
  }

  @Get(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<PropertyResponseDto> {
    return this.propertiesService.findOne(user.tenantId, id);
  }

  @Post()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  @ApiConsumes('application/json', 'multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_request, file, callback) => {
        if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)) {
          callback(new BadRequestException('Only image files are supported'), false);
          return;
        }
        callback(null, true);
      },
    })
  )
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePropertyDto,
    @UploadedFiles() files?: Array<Express.Multer.File>
  ): Promise<PropertyResponseDto> {
    const property = await this.propertiesService.create(user.tenantId, dto);
    if (!files?.length) return property;

    try {
      await this.mediaService.uploadManyProperties(user.tenantId, property.id, files);
      return await this.propertiesService.findOne(user.tenantId, property.id);
    } catch (error) {
      await this.mediaService.removeAllPropertyPhotos(user.tenantId, property.id);
      await this.propertiesService.remove(user.tenantId, property.id);
      throw error;
    }
  }

  @Patch(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePropertyDto
  ): Promise<PropertyResponseDto> {
    return this.propertiesService.update(user.tenantId, id, dto);
  }

  @Delete(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<PropertyResponseDto> {
    return this.removeWithMedia(user.tenantId, id);
  }

  private async removeWithMedia(tenantId: string, id: string): Promise<PropertyResponseDto> {
    await this.mediaService.removeAllPropertyPhotos(tenantId, id);
    return this.propertiesService.remove(tenantId, id);
  }
}
