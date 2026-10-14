import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { PrismaService } from '../../database/prisma.service';
import { Role } from '../users/roles.enum';

type JwtPayload = {
  sub: string;
  email: string;
  role?: string;
  tenantId?: string;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private prisma: PrismaService
  ) {
    const secret = config.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }

    const activeTenantId = payload.tenantId ?? user.tenantId;
    const membership = await this.prisma.tenantMembership.findUnique({
      where: { userId_tenantId: { userId: user.id, tenantId: activeTenantId } },
    });
    if (!membership?.isActive) throw new UnauthorizedException('Merchant access denied');

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: membership.role as Role,
      tenantId: membership.tenantId,
      idSeller: membership.tenantId,
    };
  }
}
