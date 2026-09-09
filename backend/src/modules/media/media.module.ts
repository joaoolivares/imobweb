import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../users/roles.guard';
import { IMAGE_PROCESSOR } from './image-processor';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { SharpImageProcessor } from './sharp-image.processor';
import { S3StorageProvider } from './s3-storage.provider';
import { STORAGE_PROVIDER } from './storage-provider';

@Module({
  imports: [ConfigModule, AuthModule],
  controllers: [MediaController],
  providers: [
    MediaService,
    RolesGuard,
    S3StorageProvider,
    { provide: STORAGE_PROVIDER, useExisting: S3StorageProvider },
    { provide: IMAGE_PROCESSOR, useClass: SharpImageProcessor },
  ],
  exports: [STORAGE_PROVIDER],
})
export class MediaModule {}
