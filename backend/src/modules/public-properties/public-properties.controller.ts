import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ListPublicPropertiesDto } from './dto/list-public-properties.dto';
import {
  PaginatedPublicPropertiesDto,
  PublicPropertyResponseDto,
} from './dto/public-property.response.dto';
import { PublicPropertiesService } from './public-properties.service';

@ApiTags('public-properties')
@Controller('public/merchants/:identifier/properties')
export class PublicPropertiesController {
  constructor(private readonly publicPropertiesService: PublicPropertiesService) {}

  @Get()
  findAvailableByMerchant(
    @Param('identifier') identifier: string,
    @Query() query: ListPublicPropertiesDto
  ): Promise<PaginatedPublicPropertiesDto> {
    return this.publicPropertiesService.findAvailableByMerchant(identifier, query);
  }

  @Get(':slug')
  findByMerchantAndSlug(
    @Param('identifier') identifier: string,
    @Param('slug') slug: string
  ): Promise<PublicPropertyResponseDto> {
    return this.publicPropertiesService.findByMerchantAndSlug(identifier, slug);
  }
}
