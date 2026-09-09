import { Controller, Get, Headers, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BffAuthGuard } from './bff-auth.guard';
import { BffService } from './bff.service';
import { DashboardResponseDto } from './dto/dashboard.response.dto';

@ApiTags('bff')
@Controller()
export class BffController {
  constructor(private bffService: BffService) {}

  @Get('dashboard')
  @ApiBearerAuth()
  @UseGuards(BffAuthGuard)
  getDashboard(@Headers('authorization') authorization: string): Promise<DashboardResponseDto> {
    return this.bffService.getDashboard(authorization);
  }

  @Get('branding/:identifier')
  getBranding(@Param('identifier') identifier: string): Promise<Record<string, unknown>> {
    return this.bffService.getBranding(identifier);
  }
}
