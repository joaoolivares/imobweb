import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/current-user.decorator';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { AuthService } from './auth.service';
import { CreateMerchantDto } from './dto/create-merchant.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UserDto } from './dto/user.dto';
import { SwitchMerchantDto } from './dto/switch-merchant.dto';
import { MerchantMembershipDto } from './dto/merchant-membership.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  register(@Body() registerDto: RegisterDto): Promise<UserDto> {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() loginDto: LoginDto): Promise<{ access_token: string }> {
    return this.authService.login(loginDto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  getProfile(@CurrentUser() user: AuthenticatedUser): UserDto {
    return user;
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('merchants')
  getMerchants(@CurrentUser() user: AuthenticatedUser): Promise<MerchantMembershipDto[]> {
    return this.authService.getMerchantMemberships(user.id, user.tenantId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('merchants')
  createMerchant(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMerchantDto
  ): Promise<MerchantMembershipDto> {
    return this.authService.createMerchant(user, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('merchant/switch')
  @HttpCode(HttpStatus.OK)
  switchMerchant(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SwitchMerchantDto
  ): Promise<{ access_token: string }> {
    return this.authService.switchMerchant(user, dto);
  }
}
