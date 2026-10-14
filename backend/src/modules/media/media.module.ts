import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../users/roles.guard';
import { IMAGE_PROCESSOR } from './image-processor';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { SharpImageProcessor } from './sharp-image.processor';
import { S3StorageProvider } from './s3-storage.provider';
import { LocalMockStorageProvider } from './local-mock-storage.provider';
import { STORAGE_PROVIDER } from './storage-provider';

@Module({
  imports: [ConfigModule, AuthModule],
  controllers: [MediaController],
  providers: [
    MediaService,
    RolesGuard,
    S3StorageProvider,
    LocalMockStorageProvider,
    {
      provide: STORAGE_PROVIDER,
      useFactory: (config: ConfigService, s3: S3StorageProvider, localMock: LocalMockStorageProvider) => {
        if (!config.get<string>('S3_BUCKET') && config.get<string>('NODE_ENV') !== 'production') {
          console.warn('[MediaModule] S3_BUCKET is missing; using local mock media storage for development.');
          return localMock;
        }
        return s3;
      },
      inject: [ConfigService, S3StorageProvider, LocalMockStorageProvider],
    },
    { provide: IMAGE_PROCESSOR, useClass: SharpImageProcessor },
  ],
  exports: [STORAGE_PROVIDER, MediaService],
})
export class MediaModule {}
