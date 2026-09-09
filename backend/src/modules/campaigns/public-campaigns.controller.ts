import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublicCampaignsService } from './public-campaigns.service';
import { PublicCampaignResponseDto } from './dto/public-campaign.response.dto';

@ApiTags('public-campaigns')
@Controller('public/campaigns')
export class PublicCampaignsController {
  constructor(private publicCampaignsService: PublicCampaignsService) {}

  @Get(':slug')
  findBySlug(@Param('slug') slug: string): Promise<PublicCampaignResponseDto> {
    return this.publicCampaignsService.findBySlug(slug);
  }
}
