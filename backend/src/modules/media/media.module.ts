import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../users/roles.guard';
import { IMAGE_PROCESSOR } from './image-processor';
import { MediaController } from './media.controller';
import { PropertyMediaController } from './property-media.controller';
import { MediaService } from './media.service';
import { SharpImageProcessor } from './sharp-image.processor';
import { SupabaseStorageProvider } from './supabase-storage.provider';
import { LocalMockStorageProvider } from './local-mock-storage.provider';
import { STORAGE_PROVIDER } from './storage-provider';

@Module({
  imports: [ConfigModule, AuthModule],
  controllers: [MediaController, PropertyMediaController],
  providers: [
    MediaService,
    RolesGuard,
    SupabaseStorageProvider,
    LocalMockStorageProvider,
    {
      provide: STORAGE_PROVIDER,
      useFactory: (
        config: ConfigService,
        supabase: SupabaseStorageProvider,
        localMock: LocalMockStorageProvider
      ) => {
        if (
          !config.get<string>('SUPABASE_STORAGE_BUCKET') &&
          config.get<string>('NODE_ENV') !== 'production'
        ) {
          console.warn(
            '[MediaModule] SUPABASE_STORAGE_BUCKET is missing; using local mock media storage for development.'
          );
          return localMock;
        }
        return supabase;
      },
      inject: [ConfigService, SupabaseStorageProvider, LocalMockStorageProvider],
    },
    { provide: IMAGE_PROCESSOR, useClass: SharpImageProcessor },
  ],
  exports: [STORAGE_PROVIDER, MediaService],
})
export class MediaModule {}
