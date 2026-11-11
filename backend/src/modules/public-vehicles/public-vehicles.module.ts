import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { PublicVehiclesController } from './public-vehicles.controller';
import { PublicVehiclesService } from './public-vehicles.service';

@Module({
  imports: [MediaModule],
  controllers: [PublicVehiclesController],
  providers: [PublicVehiclesService],
  exports: [PublicVehiclesService],
})
export class PublicVehiclesModule {}
