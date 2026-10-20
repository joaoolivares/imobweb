import { Module } from '@nestjs/common';
import { PublicContactMailerService } from './public-contact-mailer.service';
import { PublicContactsController } from './public-contacts.controller';
import { PublicContactsService } from './public-contacts.service';

@Module({
  controllers: [PublicContactsController],
  providers: [PublicContactsService, PublicContactMailerService],
})
export class PublicContactsModule {}
