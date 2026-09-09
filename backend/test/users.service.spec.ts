import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { UsersService } from '../src/modules/users/users.service';
import { PrismaService } from '../src/database/prisma.service';
import { Role } from '../src/modules/users/roles.enum';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      findMany: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(UsersService);
  });

  describe('create', () => {
    it('should throw if email already exists', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });

      await expect(
        service.create(
          {
            email: 'test@example.com',
            password: 'password123',
            name: 'Test User',
            role: Role.SELLER,
          },
          'tenant-1',
          Role.OWNER
        )
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('should create a new user successfully', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        passwordHash: 'hashed',
        name: 'Test User',
        role: Role.SELLER,
        tenantId: 'tenant-1',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.create(
        {
          email: 'test@example.com',
          password: 'password123',
          name: 'Test User',
          role: Role.SELLER,
        },
        'tenant-1',
        Role.OWNER
      );

      expect(result.email).toBe('test@example.com');
      expect(result).not.toHaveProperty('passwordHash');
    });
  });

  describe('findOne', () => {
    it('should return a user if found', async () => {
      prisma.user.findFirst.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        name: 'Test User',
        role: Role.OWNER,
        tenantId: 'tenant-1',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.findOne('user-1', 'tenant-1');
      expect(result.id).toBe('user-1');
    });

    it('should throw if user not found', async () => {
      prisma.user.findFirst.mockResolvedValue(null);

      await expect(service.findOne('missing', 'tenant-1')).rejects.toBeInstanceOf(
        NotFoundException
      );
    });
  });
});
