import { Controller, Get, Headers, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BffAuthGuard } from './bff-auth.guard';
import { BffService } from './bff.service';
import { DashboardResponseDto } from './dto/dashboard.response.dto';

@ApiTags('bff')
@Controller()
export class BffController {
  constructor(private bffService: BffService) {}

  @Get('health')
  health() {
    return { status: 'ok' };
  }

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

  @Get('fipe/cars/brands')
  @UseGuards(BffAuthGuard)
  getFipeCarBrands() {
    return this.bffService.getFipeCarBrands();
  }

  @Get('fipe/cars/brands/:brandId/models')
  @UseGuards(BffAuthGuard)
  getFipeCarModels(@Param('brandId') brandId: string) {
    return this.bffService.getFipeCarModels(brandId);
  }

  @Get('fipe/cars/brands/:brandId/models/:modelId/years')
  @UseGuards(BffAuthGuard)
  getFipeCarYears(@Param('brandId') brandId: string, @Param('modelId') modelId: string) {
    return this.bffService.getFipeCarYears(brandId, modelId);
  }

  @Get('fipe/cars/brands/:brandId/models/:modelId/years/:yearId')
  @UseGuards(BffAuthGuard)
  getFipeCarPrice(
    @Param('brandId') brandId: string,
    @Param('modelId') modelId: string,
    @Param('yearId') yearId: string
  ) {
    return this.bffService.getFipeCarPrice(brandId, modelId, yearId);
  }
}
