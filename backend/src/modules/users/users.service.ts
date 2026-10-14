import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { toUserResponse } from '../../common/user.mapper';
import { assertCanAssignRole } from '../../common/roles';
import { PrismaService } from '../../database/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateTenantMembershipDto } from './dto/create-tenant-membership.dto';
import { UserResponseDto } from './dto/user.response.dto';
import { Role } from './roles.enum';

const userPublicSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  tenantId: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(
    createUserDto: CreateUserDto,
    tenantId: string,
    actorRole: Role
  ): Promise<UserResponseDto> {
    assertCanAssignRole(actorRole, createUserDto.role);

    const existingUser = await this.prisma.user.findUnique({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(createUserDto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: createUserDto.email,
        passwordHash,
        name: createUserDto.name,
        role: createUserDto.role,
        tenantId,
        isActive: true,
      },
    });
    await this.prisma.tenantMembership.create({
      data: {
        userId: user.id,
        tenantId,
        role: createUserDto.role,
        isActive: true,
      },
    });

    return { ...toUserResponse(user), tenantId, role: createUserDto.role };
  }

  async addMembership(
    dto: CreateTenantMembershipDto,
    tenantId: string,
    actorRole: Role
  ): Promise<UserResponseDto> {
    assertCanAssignRole(actorRole, dto.role);
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new NotFoundException('Usuário não encontrado; crie a conta antes de vinculá-la.');

    const existing = await this.prisma.tenantMembership.findUnique({
      where: { userId_tenantId: { userId: user.id, tenantId } },
    });
    if (existing?.isActive) throw new ConflictException('Usuário já está vinculado a esta revenda.');

    const membership = existing
      ? await this.prisma.tenantMembership.update({
          where: { userId_tenantId: { userId: user.id, tenantId } },
          data: { role: dto.role, isActive: true },
        })
      : await this.prisma.tenantMembership.create({
          data: { userId: user.id, tenantId, role: dto.role, isActive: true },
        });

    return { ...toUserResponse(user), tenantId, role: membership.role as Role };
  }

  async findAll(tenantId: string): Promise<UserResponseDto[]> {
    const memberships = await this.prisma.tenantMembership.findMany({
      where: { tenantId, isActive: true },
    });
    const users = await Promise.all(memberships.map(async membership => {
      const user = await this.prisma.user.findUnique({
        where: { id: membership.userId },
        select: userPublicSelect,
      });
      return user
        ? { ...toUserResponse(user), tenantId, role: membership.role as Role }
        : null;
    }));
    return users.filter((user): user is UserResponseDto => user !== null);
  }

  async findOne(id: string, tenantId: string): Promise<UserResponseDto> {
    const membership = await this.prisma.tenantMembership.findUnique({
      where: { userId_tenantId: { userId: id, tenantId } },
    });
    const user = membership?.isActive
      ? await this.prisma.user.findUnique({ where: { id }, select: userPublicSelect })
      : null;
    if (!user || !membership) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return { ...toUserResponse(user), tenantId, role: membership.role as Role };
  }

  async update(
    id: string,
    tenantId: string,
    updateUserDto: UpdateUserDto,
    actorRole: Role
  ): Promise<UserResponseDto> {
    const membership = await this.prisma.tenantMembership.findUnique({
      where: { userId_tenantId: { userId: id, tenantId } },
    });
    const existingUser = membership?.isActive
      ? await this.prisma.user.findUnique({ where: { id } })
      : null;

    if (!existingUser || !membership) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (updateUserDto.role) {
      assertCanAssignRole(actorRole, updateUserDto.role);
    }

    if (updateUserDto.email && updateUserDto.email !== existingUser.email) {
      const emailExists = await this.prisma.user.findUnique({
        where: { email: updateUserDto.email },
      });

      if (emailExists) {
        throw new ConflictException('User with this email already exists');
      }
    }

    const { password, role, ...rest } = updateUserDto;
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...rest,
        ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}),
        ...(role && existingUser.tenantId === tenantId ? { role } : {}),
      },
      select: userPublicSelect,
    });
    const updatedMembership = role
      ? await this.prisma.tenantMembership.update({
          where: { userId_tenantId: { userId: id, tenantId } },
          data: { role },
        })
      : membership;

    return { ...toUserResponse(user), tenantId, role: updatedMembership.role as Role };
  }

  async remove(id: string, tenantId: string): Promise<UserResponseDto> {
    const membership = await this.prisma.tenantMembership.findUnique({
      where: { userId_tenantId: { userId: id, tenantId } },
    });
    const existingUser = membership?.isActive
      ? await this.prisma.user.findUnique({ where: { id } })
      : null;

    if (!existingUser || !membership) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    const otherMemberships = (await this.prisma.tenantMembership.findMany({
      where: { userId: id, isActive: true },
    })).filter(item => item.tenantId !== tenantId);
    await this.prisma.tenantMembership.delete({
      where: { userId_tenantId: { userId: id, tenantId } },
    });

    if (otherMemberships.length === 0) {
      const deletedUser = await this.prisma.user.delete({ where: { id }, select: userPublicSelect });
      return { ...toUserResponse(deletedUser), tenantId, role: membership.role as Role };
    }

    const user = existingUser.tenantId === tenantId
      ? await this.prisma.user.update({
          where: { id },
          data: { tenantId: otherMemberships[0].tenantId, role: otherMemberships[0].role },
          select: userPublicSelect,
        })
      : existingUser;

    return { ...toUserResponse(user), tenantId, role: membership.role as Role };
  }
}
