import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MediaModule } from '../media/media.module';
import { RolesGuard } from '../users/roles.guard';
import { CampaignsController } from './campaigns.controller';
import { CampaignsService } from './campaigns.service';
import { PublicCampaignsController } from './public-campaigns.controller';
import { PublicCampaignsService } from './public-campaigns.service';

@Module({
  imports: [AuthModule, MediaModule],
  controllers: [CampaignsController, PublicCampaignsController],
  providers: [CampaignsService, PublicCampaignsService, RolesGuard],
})
export class CampaignsModule {}
