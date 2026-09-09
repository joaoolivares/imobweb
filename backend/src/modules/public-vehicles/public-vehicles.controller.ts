import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublicVehiclesService } from './public-vehicles.service';
import { PublicVehicleResponseDto } from './dto/public-vehicle.response.dto';

@ApiTags('public-vehicles')
@Controller('public/vehicles')
export class PublicVehiclesController {
  constructor(private publicVehiclesService: PublicVehiclesService) {}

  @Get(':slug')
  findBySlug(@Param('slug') slug: string): Promise<PublicVehicleResponseDto> {
    return this.publicVehiclesService.findBySlug(slug);
  }
}
