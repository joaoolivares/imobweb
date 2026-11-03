import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../database/prisma.service';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { Role } from '../users/roles.enum';
import { CreateMerchantDto } from './dto/create-merchant.dto';
import { LoginDto } from './dto/login.dto';
import { MerchantMembershipDto } from './dto/merchant-membership.dto';
import { RegisterDto } from './dto/register.dto';
import { SwitchMerchantDto } from './dto/switch-merchant.dto';
import { UserDto } from './dto/user.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService
  ) {}

  async register(registerDto: RegisterDto): Promise<UserDto> {
    const { email, password, name } = registerDto;

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const slug = this.buildTenantSlug(name);

    const tenant = await this.prisma.tenant.create({
      data: {
        name: `Revenda de ${name}`,
        slug,
      },
    });

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        role: 'OWNER',
        tenantId: tenant.id,
      },
    });
    await this.prisma.tenantMembership.create({
      data: {
        userId: user.id,
        tenantId: tenant.id,
        role: user.role,
        isActive: true,
      },
    });

    return this.toUserDto(user);
  }

  async login(loginDto: LoginDto): Promise<{ access_token: string }> {
    const { email, password } = loginDto;

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const membership = await this.prisma.tenantMembership.findUnique({
      where: { userId_tenantId: { userId: user.id, tenantId: user.tenantId } },
    });
    if (!membership?.isActive) throw new UnauthorizedException('No active merchant membership');

    return { access_token: this.createAccessToken(user, membership.tenantId, membership.role as Role) };
  }

  async getMerchantMemberships(userId: string, currentTenantId: string): Promise<MerchantMembershipDto[]> {
    const memberships = await this.prisma.tenantMembership.findMany({
      where: { userId, isActive: true },
      include: { tenant: { select: { id: true, name: true, slug: true } } },
      orderBy: { tenant: { name: 'asc' } },
    });

    return memberships.map(membership => ({
      idSeller: membership.tenant.id,
      name: membership.tenant.name,
      slug: membership.tenant.slug,
      role: membership.role as Role,
      isActive: membership.isActive,
      isCurrent: membership.tenantId === currentTenantId,
    }));
  }

  async createMerchant(user: AuthenticatedUser, dto: CreateMerchantDto): Promise<MerchantMembershipDto> {
    const name = dto.name.trim();
    const tenant = await this.prisma.tenant.create({
      data: { name, slug: this.buildTenantSlug(name) },
    });
    const membership = await this.prisma.tenantMembership.create({
      data: { userId: user.id, tenantId: tenant.id, role: 'OWNER', isActive: true },
    });

    return {
      idSeller: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      role: membership.role as Role,
      isActive: membership.isActive,
      isCurrent: false,
    };
  }

  async switchMerchant(user: AuthenticatedUser, dto: SwitchMerchantDto): Promise<{ access_token: string }> {
    const membership = await this.prisma.tenantMembership.findUnique({
      where: { userId_tenantId: { userId: user.id, tenantId: dto.idSeller } },
    });
    if (!membership?.isActive) throw new UnauthorizedException('Merchant access denied');

    return {
      access_token: this.createAccessToken(user, membership.tenantId, membership.role as Role),
    };
  }

  private createAccessToken(user: Pick<AuthenticatedUser, 'id' | 'email'>, tenantId: string, role: Role): string {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role,
      tenantId,
      idSeller: tenantId,
    });
  }

  private toUserDto(user: {
    id: string;
    email: string;
    name: string;
    role: string;
    tenantId: string;
  }): UserDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.tenantId,
      idSeller: user.tenantId,
    };
  }

  private buildTenantSlug(name: string): string {
    const base =
      name
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'tenant';

    return `${base}-${Date.now().toString(36)}`;
  }
}
