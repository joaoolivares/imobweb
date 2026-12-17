import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../users/roles.enum';
import { Roles } from '../users/roles.decorator';
import { RolesGuard } from '../users/roles.guard';
import { CreateLeadDto, CreateLeadNoteDto, MoveLeadDto, UpdateLeadDto } from './leads.dto';
import { LeadsService } from './leads.service';

@ApiTags('leads')
@ApiBearerAuth()
@Controller('leads')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Get('board')
  getBoard(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
    @Query('source') source?: string,
    @Query('vehicleId') vehicleId?: string,
    @Query('propertyId') propertyId?: string
  ) {
    return this.leadsService.getBoard(user.tenantId, { search, source, vehicleId, propertyId });
  }

  @Get(':id')
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.leadsService.getById(user.tenantId, id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateLeadDto) {
    return this.leadsService.create(user.tenantId, dto);
  }

  @Patch(':id/move')
  move(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveLeadDto
  ) {
    return this.leadsService.move(user, id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLeadDto
  ) {
    return this.leadsService.update(user, id, dto);
  }

  @Post(':id/notes')
  addNote(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateLeadNoteDto
  ) {
    return this.leadsService.addNote(user, id, dto.content);
  }
}
