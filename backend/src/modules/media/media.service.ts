import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { PrismaService } from '../../database/prisma.service';
import { ImageProcessor, IMAGE_PROCESSOR } from './image-processor';
import { CreateMediaDto } from './dto/create-media.dto';
import { MediaResponseDto } from './dto/media.response.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import { StorageProvider, STORAGE_PROVIDER } from './storage-provider';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

@Injectable()
export class MediaService {
  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private storage: StorageProvider,
    @Inject(IMAGE_PROCESSOR) private imageProcessor: ImageProcessor
  ) {}

  async upload(
    tenantId: string,
    vehicleId: string,
    file: Express.Multer.File,
    dto: CreateMediaDto
  ): Promise<MediaResponseDto> {
    await this.ensureVehicle(tenantId, vehicleId);
    this.validateFile(file);

    let processed;
    try {
      processed = await this.imageProcessor.optimize({
        buffer: file.buffer,
        mimeType: file.mimetype,
      });
    } catch {
      throw new BadRequestException('The uploaded file is not a valid image');
    }
    if (!processed.buffer.length) {
      throw new BadRequestException('The uploaded image is empty');
    }
    const extension = processed.mimeType === 'application/pdf' ? 'pdf' : 'webp';
    const storageKey = `tenants/${tenantId}/vehicles/${vehicleId}/${randomUUID()}.${extension}`;
    const uploaded = await this.storage.upload({
      key: storageKey,
      body: processed.buffer,
      contentType: processed.mimeType,
    });

    try {
      const media = await this.prisma.vehicleMedia.create({
        data: {
          tenantId,
          vehicleId,
          type: dto.type,
          position: dto.position,
          url: uploaded.url,
          storageKey: uploaded.key,
          filename: file.originalname,
          mimeType: processed.mimeType,
          size: processed.buffer.length,
          width: processed.width,
          height: processed.height,
        },
      });
      return media;
    } catch (error) {
      await this.storage.delete(uploaded.key);
      throw error;
    }
  }

  async uploadMany(
    tenantId: string,
    vehicleId: string,
    files: Express.Multer.File[],
    dto: CreateMediaDto
  ): Promise<MediaResponseDto[]> {
    if (files.length > 10) {
      throw new BadRequestException('No more than 10 files can be uploaded at once');
    }

    const uploaded: MediaResponseDto[] = [];
    try {
      for (const [index, file] of files.entries()) {
        uploaded.push(await this.upload(tenantId, vehicleId, file, {
          ...dto,
          position: (dto.position ?? 0) + index,
        }));
      }
      return uploaded;
    } catch (error) {
      await Promise.allSettled(uploaded.map(media => this.remove(tenantId, vehicleId, media.id)));
      throw error;
    }
  }

  async findAll(tenantId: string, vehicleId: string): Promise<MediaResponseDto[]> {
    await this.ensureVehicle(tenantId, vehicleId);
    const media = await this.prisma.vehicleMedia.findMany({
      where: { tenantId, vehicleId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
    return Promise.all(media.map(item => this.withFreshUrl(item)));
  }

  async remove(tenantId: string, vehicleId: string, mediaId: string): Promise<MediaResponseDto> {
    const media = await this.findMedia(tenantId, vehicleId, mediaId);
    await this.prisma.vehicleMedia.delete({ where: { id_tenantId: { id: mediaId, tenantId } } });
    await this.storage.delete(media.storageKey);
    return media;
  }

  async update(
    tenantId: string,
    vehicleId: string,
    mediaId: string,
    dto: UpdateMediaDto
  ): Promise<MediaResponseDto> {
    await this.findMedia(tenantId, vehicleId, mediaId);
    const media = await this.prisma.vehicleMedia.update({
      where: { id_tenantId: { id: mediaId, tenantId } },
      data: dto,
    });
    return this.withFreshUrl(media);
  }

  private async findMedia(tenantId: string, vehicleId: string, mediaId: string) {
    await this.ensureVehicle(tenantId, vehicleId);
    const media = await this.prisma.vehicleMedia.findFirst({
      where: { id: mediaId, tenantId, vehicleId },
    });
    if (!media) {
      throw new NotFoundException(`Media with ID ${mediaId} not found`);
    }
    return media;
  }

  private async ensureVehicle(tenantId: string, vehicleId: string): Promise<void> {
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, tenantId } });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID ${vehicleId} not found`);
    }
  }

  private validateFile(file: Express.Multer.File): void {
    if (!file || !file.buffer) {
      throw new BadRequestException('A file is required');
    }
    if (file.size === 0) {
      throw new BadRequestException('The uploaded file is empty');
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('File size must be at most 10 MB');
    }
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Unsupported file type');
    }
  }

  private async withFreshUrl(media: MediaResponseDto & { tenantId: string }): Promise<MediaResponseDto> {
    if (media.storageKey.startsWith('tenants/')) {
      return { ...media, url: await this.storage.getUrl(media.storageKey) };
    }

    const legacyFilename = basename(media.storageKey);
    if (legacyFilename !== media.storageKey) return media;

    let source: Buffer;
    try {
      source = await readFile(join(process.cwd(), 'uploads', 'vehicles', legacyFilename));
    } catch {
      return media;
    }

    const processed = await this.imageProcessor.optimize({ buffer: source, mimeType: media.mimeType });
    const extension = processed.mimeType === 'application/pdf' ? 'pdf' : 'webp';
    const storageKey = `tenants/${media.tenantId}/vehicles/${media.vehicleId}/${randomUUID()}.${extension}`;
    const uploaded = await this.storage.upload({
      key: storageKey,
      body: processed.buffer,
      contentType: processed.mimeType,
    });

    try {
      const migrated = await this.prisma.vehicleMedia.update({
        where: { id_tenantId: { id: media.id, tenantId: media.tenantId } },
        data: {
          storageKey: uploaded.key,
          url: uploaded.url,
          mimeType: processed.mimeType,
          size: processed.buffer.length,
          width: processed.width,
          height: processed.height,
        },
      });
      return { ...migrated, url: await this.storage.getUrl(uploaded.key) };
    } catch (error) {
      await this.storage.delete(uploaded.key);
      throw error;
    }
  }
}
