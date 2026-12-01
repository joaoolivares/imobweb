import { Module } from '@nestjs/common';
import { PublicContactMailerService } from './public-contact-mailer.service';
import { PublicContactsController } from './public-contacts.controller';
import { PublicContactsService } from './public-contacts.service';
import { DemoRequestsController } from './demo-requests.controller';
import { DemoRequestsService } from './demo-requests.service';

@Module({
  controllers: [PublicContactsController, DemoRequestsController],
  providers: [PublicContactsService, PublicContactMailerService, DemoRequestsService],
})
export class PublicContactsModule {}
