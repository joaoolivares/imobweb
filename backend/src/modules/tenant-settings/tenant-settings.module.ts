import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MediaModule } from '../media/media.module';
import { RolesGuard } from '../users/roles.guard';
import { TenantSettingsController } from './tenant-settings.controller';
import { TenantSettingsService } from './tenant-settings.service';

@Module({
  imports: [AuthModule, MediaModule],
  controllers: [TenantSettingsController],
  providers: [TenantSettingsService, RolesGuard],
  exports: [TenantSettingsService],
})
export class TenantSettingsModule {}
