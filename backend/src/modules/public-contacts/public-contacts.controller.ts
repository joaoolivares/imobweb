import { Body, Controller, Ip, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreatePublicContactDto } from './dto/create-public-contact.dto';
import { PublicContactsService } from './public-contacts.service';

@ApiTags('public-contacts')
@Controller('public/merchants/:identifier/contacts')
export class PublicContactsController {
  constructor(private readonly publicContactsService: PublicContactsService) {}

  @Post()
  create(
    @Param('identifier') identifier: string,
    @Ip() clientIp: string,
    @Body() dto: CreatePublicContactDto
  ) {
    return this.publicContactsService.create(identifier, dto, clientIp);
  }
}
