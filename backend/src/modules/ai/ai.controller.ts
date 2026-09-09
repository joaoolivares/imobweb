import { Controller, Get, Param, ParseUUIDPipe, Post, UseGuards, Body } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../users/roles.enum';
import { Roles } from '../users/roles.decorator';
import { RolesGuard } from '../users/roles.guard';
import { AiService } from './ai.service';
import { ApproveAiSuggestionDto } from './dto/approve-ai-suggestion.dto';
import { AiSuggestionResponseDto } from './dto/ai-suggestion.response.dto';

@ApiTags('vehicle-ai')
@ApiBearerAuth()
@Controller('vehicles/:vehicleId/ai')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AiController {
  constructor(private aiService: AiService) {}

  @Post('analyze')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  analyze(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string
  ): Promise<AiSuggestionResponseDto> {
    return this.aiService.analyzeImages(user.tenantId, vehicleId);
  }

  @Post('description')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  description(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string
  ): Promise<AiSuggestionResponseDto> {
    return this.aiService.generateDescription(user.tenantId, vehicleId);
  }

  @Get('suggestions')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string
  ): Promise<AiSuggestionResponseDto[]> {
    return this.aiService.listSuggestions(user.tenantId, vehicleId);
  }

  @Post('suggestions/:suggestionId/approve')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('suggestionId', ParseUUIDPipe) suggestionId: string,
    @Body() dto: ApproveAiSuggestionDto
  ): Promise<AiSuggestionResponseDto> {
    return this.aiService.approve(user.tenantId, vehicleId, suggestionId, dto);
  }

  @Post('suggestions/:suggestionId/reject')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Param('suggestionId', ParseUUIDPipe) suggestionId: string
  ): Promise<AiSuggestionResponseDto> {
    return this.aiService.reject(user.tenantId, vehicleId, suggestionId);
  }
}
