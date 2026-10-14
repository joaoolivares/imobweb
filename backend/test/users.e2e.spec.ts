import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { InMemoryPrisma } from './helpers/in-memory-prisma';

const missingId = '00000000-0000-4000-8000-000000000000';

describe('Users (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;
  let ownerId: string;
  let database: InMemoryPrisma;

  beforeAll(async () => {
    database = new InMemoryPrisma();
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(database)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      })
    );
    await app.init();

    const registerResponse = await request(app.getHttpServer()).post('/auth/register').send({
      email: 'owner@example.com',
      password: 'password123',
      name: 'Owner User',
    });
    ownerId = registerResponse.body.id;

    const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
      email: 'owner@example.com',
      password: 'password123',
    });
    accessToken = loginResponse.body.access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/users (GET)', () => {
    it('should return the owner initially', async () => {
      const response = await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toHaveProperty('email', 'owner@example.com');
    });

    it('should return a list of users after creating some', async () => {
      await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'user1@example.com',
          password: 'password123',
          name: 'User One',
          role: 'ADMIN',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'user2@example.com',
          password: 'password123',
          name: 'User Two',
          role: 'SELLER',
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const emails = response.body.map((user: { email: string }) => user.email);
      expect(emails).toEqual(
        expect.arrayContaining(['owner@example.com', 'user1@example.com', 'user2@example.com'])
      );
    });
  });

  describe('/users/:id (GET)', () => {
    it('should return a single user by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/users/${ownerId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', ownerId);
      expect(response.body).toHaveProperty('email', 'owner@example.com');
    });

    it('should return 404 for non-existent user', async () => {
      await request(app.getHttpServer())
        .get(`/users/${missingId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });

  describe('/users (POST)', () => {
    it('should create a new user', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'newuser@example.com',
          password: 'password123',
          name: 'New User',
          role: 'SELLER',
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('email', 'newuser@example.com');
      expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('should return 409 if email already exists', async () => {
      await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'duplicate@example.com',
          password: 'password123',
          name: 'First User',
          role: 'ADMIN',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'duplicate@example.com',
          password: 'password123',
          name: 'Second User',
          role: 'SELLER',
        })
        .expect(409);
    });

    it('should return 400 if email is invalid', async () => {
      await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'invalid-email',
          password: 'password123',
          name: 'Invalid User',
          role: 'ADMIN',
        })
        .expect(400);
    });
  });

  describe('/users/merchant-membership (POST)', () => {
    it('links an existing account to the active merchant with a store-specific role', async () => {
      const otherTenant = await database.tenant.create({
        data: { name: 'Second Store', slug: 'second-store-users-test' },
      });
      const secondOwner = await database.user.create({
        data: {
          email: 'second-owner@example.com',
          passwordHash: await bcrypt.hash('password123', 10),
          name: 'Second Owner',
          role: 'OWNER',
          tenantId: otherTenant.id,
          isActive: true,
        },
      });
      await database.tenantMembership.create({
        data: { userId: secondOwner.id, tenantId: otherTenant.id, role: 'OWNER', isActive: true },
      });

      const secondLogin = await request(app.getHttpServer()).post('/auth/login').send({
        email: 'second-owner@example.com',
        password: 'password123',
      }).expect(200);

      const linked = await request(app.getHttpServer())
        .post('/users/merchant-membership')
        .set('Authorization', `Bearer ${secondLogin.body.access_token}`)
        .send({ email: 'owner@example.com', role: 'SELLER' })
        .expect(201);

      expect(linked.body).toMatchObject({
        id: ownerId,
        tenantId: otherTenant.id,
        role: 'SELLER',
      });

      const list = await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${secondLogin.body.access_token}`)
        .expect(200);
      expect(list.body.map((member: { email: string }) => member.email)).toContain('owner@example.com');
    });
  });

  describe('/users/:id (PATCH)', () => {
    let userId: string;

    beforeAll(async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'updateuser@example.com',
          password: 'password123',
          name: 'Update User',
          role: 'SELLER',
        })
        .expect(201);

      userId = createResponse.body.id;
    });

    it('should update a user', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Updated Name',
          role: 'ADMIN',
        })
        .expect(200);

      expect(response.body).toHaveProperty('name', 'Updated Name');
      expect(response.body).toHaveProperty('role', 'ADMIN');
    });

    it('should return 409 if trying to update to an existing email', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'owner@example.com',
        })
        .expect(409);
    });

    it('should return 404 for non-existent user', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${missingId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Wont Work' })
        .expect(404);
    });
  });

  describe('/users/:id (DELETE)', () => {
    let userId: string;

    beforeAll(async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'deleteuser@example.com',
          password: 'password123',
          name: 'Delete User',
          role: 'SELLER',
        })
        .expect(201);

      userId = createResponse.body.id;
    });

    it('should delete a user', async () => {
      await request(app.getHttpServer())
        .delete(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .get(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('should return 404 for non-existent user', async () => {
      await request(app.getHttpServer())
        .delete(`/users/${missingId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });

  describe('Authorization checks', () => {
    it('should return 401 when no token is provided', async () => {
      await request(app.getHttpServer()).get('/users').expect(401);
    });

    it('should return 403 when SELLER tries to access users list', async () => {
      await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'seller@example.com',
          password: 'password123',
          name: 'Seller User',
          role: 'SELLER',
        })
        .expect(201);

      const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
        email: 'seller@example.com',
        password: 'password123',
      });

      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${loginResponse.body.access_token}`)
        .expect(403);
    });

    it('should allow ADMIN to access users', async () => {
      const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
        email: 'user1@example.com',
        password: 'password123',
      });

      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${loginResponse.body.access_token}`)
        .expect(200);
    });
  });

  describe('Tenant isolation', () => {
    let otherTenantToken: string;
    let otherTenantUserId: string;

    beforeAll(async () => {
      const registerResponse = await request(app.getHttpServer()).post('/auth/register').send({
        email: 'other-owner@example.com',
        password: 'password123',
        name: 'Other Owner',
      });
      otherTenantUserId = registerResponse.body.id;

      const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
        email: 'other-owner@example.com',
        password: 'password123',
      });
      otherTenantToken = loginResponse.body.access_token;
    });

    it('should not allow one tenant to access another tenant user', async () => {
      await request(app.getHttpServer())
        .get(`/users/${otherTenantUserId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);

      await request(app.getHttpServer())
        .get(`/users/${ownerId}`)
        .set('Authorization', `Bearer ${otherTenantToken}`)
        .expect(404);
    });

    it('should not allow one tenant to update or delete another tenant user', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${otherTenantUserId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Should Not Change' })
        .expect(404);

      await request(app.getHttpServer())
        .delete(`/users/${ownerId}`)
        .set('Authorization', `Bearer ${otherTenantToken}`)
        .expect(404);
    });
  });
});
