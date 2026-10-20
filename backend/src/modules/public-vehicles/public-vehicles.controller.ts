import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublicVehiclesService } from './public-vehicles.service';
import { PublicVehicleResponseDto } from './dto/public-vehicle.response.dto';

@ApiTags('public-vehicles')
@Controller()
export class PublicVehiclesController {
  constructor(private publicVehiclesService: PublicVehiclesService) {}

  @Get('public/vehicles/:slug')
  findBySlug(@Param('slug') slug: string): Promise<PublicVehicleResponseDto> {
    return this.publicVehiclesService.findBySlug(slug);
  }

  @Get('public/merchants/:identifier/vehicles')
  findAvailableByMerchant(@Param('identifier') identifier: string): Promise<PublicVehicleResponseDto[]> {
    return this.publicVehiclesService.findAvailableByMerchant(identifier);
  }

  @Get('public/merchants/:identifier/vehicles/:slug')
  findByMerchantAndSlug(
    @Param('identifier') identifier: string,
    @Param('slug') slug: string
  ): Promise<PublicVehicleResponseDto> {
    return this.publicVehiclesService.findByMerchantAndSlug(identifier, slug);
  }
}
