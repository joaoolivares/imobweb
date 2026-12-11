import {
  Body,
  Controller,
  Delete,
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
import { CreatePropertyDto } from './dto/create-property.dto';
import { ListPropertiesDto } from './dto/list-properties.dto';
import { PaginatedPropertiesDto, PropertyResponseDto } from './dto/property.response.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { PropertiesService } from './properties.service';

@ApiTags('properties')
@ApiBearerAuth()
@Controller('properties')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Get()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPropertiesDto
  ): Promise<PaginatedPropertiesDto> {
    return this.propertiesService.findAll(user.tenantId, query);
  }

  @Get(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<PropertyResponseDto> {
    return this.propertiesService.findOne(user.tenantId, id);
  }

  @Post()
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePropertyDto
  ): Promise<PropertyResponseDto> {
    return this.propertiesService.create(user.tenantId, dto);
  }

  @Patch(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER, Role.SELLER)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePropertyDto
  ): Promise<PropertyResponseDto> {
    return this.propertiesService.update(user.tenantId, id, dto);
  }

  @Delete(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<PropertyResponseDto> {
    return this.propertiesService.remove(user.tenantId, id);
  }
}
