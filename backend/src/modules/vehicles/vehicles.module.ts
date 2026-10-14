import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MediaModule } from '../media/media.module';
import { RolesGuard } from '../users/roles.guard';
import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';

@Module({
  imports: [AuthModule, MediaModule],
  controllers: [VehiclesController],
  providers: [VehiclesService, RolesGuard],
})
export class VehiclesModule {}
