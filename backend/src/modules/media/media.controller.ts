import {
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
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../users/roles.decorator';
import { Role } from '../users/roles.enum';
import { RolesGuard } from '../users/roles.guard';
import { CreateMediaDto } from './dto/create-media.dto';
import { MediaResponseDto } from './dto/media.response.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import { MediaService } from './media.service';

const allowedMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

@ApiTags('vehicle-media')
@ApiBearerAuth()
@Controller('vehicles/:vehicleId/media')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MediaController {
  constructor(private mediaService: MediaService) {}

  @Post()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_request, file, callback) => {
        callback(null, allowedMimeTypes.has(file.mimetype));
      },
    })
  )
  upload(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateMediaDto
  ): Promise<MediaResponseDto> {
    if (!file) {
      throw new BadRequestException('A valid file is required');
    }
    return this.mediaService.upload(user.tenantId, vehicleId, file, dto);
  }

  @Get()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string
  ): Promise<MediaResponseDto[]> {
    return this.mediaService.findAll(user.tenantId, vehicleId);
  }

  @Delete(':mediaId')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('mediaId', ParseUUIDPipe) mediaId: string
  ): Promise<MediaResponseDto> {
    return this.mediaService.remove(user.tenantId, vehicleId, mediaId);
  }

  @Patch(':mediaId')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('mediaId', ParseUUIDPipe) mediaId: string,
    @Body() dto: UpdateMediaDto
  ): Promise<MediaResponseDto> {
    return this.mediaService.update(user.tenantId, vehicleId, mediaId, dto);
  }
}
