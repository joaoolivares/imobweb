import { Body, Controller, Ip, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateDemoRequestDto } from './dto/create-demo-request.dto';
import { DemoRequestsService } from './demo-requests.service';

@ApiTags('public-demo-requests')
@Controller('public/demo-requests')
export class DemoRequestsController {
  constructor(private readonly demoRequestsService: DemoRequestsService) {}

  @Post()
  create(@Ip() clientIp: string, @Body() dto: CreateDemoRequestDto) {
    return this.demoRequestsService.create(dto, clientIp);
  }
}
