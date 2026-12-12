import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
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
import { PropertyMediaResponseDto } from './dto/property-media.response.dto';
import { MediaService } from './media.service';

const allowedPhotoMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

@ApiTags('property-media')
@ApiBearerAuth()
@Controller('properties/:propertyId/media')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PropertyMediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('bulk')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_request, file, callback) => {
        if (!allowedPhotoMimeTypes.has(file.mimetype)) {
          callback(new BadRequestException('Only image files are supported'), false);
          return;
        }
        callback(null, true);
      },
    })
  )
  uploadMany(
    @CurrentUser() user: AuthenticatedUser,
    @Param('propertyId', ParseUUIDPipe) propertyId: string,
    @UploadedFiles() files: Express.Multer.File[]
  ): Promise<PropertyMediaResponseDto[]> {
    if (!files?.length) {
      throw new BadRequestException('At least one image file is required');
    }
    return this.mediaService.uploadManyProperties(user.tenantId, propertyId, files);
  }

  @Get()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Param('propertyId', ParseUUIDPipe) propertyId: string
  ): Promise<PropertyMediaResponseDto[]> {
    return this.mediaService.findAllPropertyPhotos(user.tenantId, propertyId);
  }

  @Delete(':photoId')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('propertyId', ParseUUIDPipe) propertyId: string,
    @Param('photoId', ParseUUIDPipe) photoId: string
  ): Promise<PropertyMediaResponseDto> {
    return this.mediaService.removePropertyPhoto(user.tenantId, propertyId, photoId);
  }
}
