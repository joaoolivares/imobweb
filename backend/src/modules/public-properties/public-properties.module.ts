import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { PublicPropertiesController } from './public-properties.controller';
import { PublicPropertiesService } from './public-properties.service';

@Module({
  imports: [MediaModule],
  controllers: [PublicPropertiesController],
  providers: [PublicPropertiesService],
  exports: [PublicPropertiesService],
})
export class PublicPropertiesModule {}
