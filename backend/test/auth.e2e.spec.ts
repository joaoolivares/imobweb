import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { InMemoryPrisma } from './helpers/in-memory-prisma';

describe('Authentication (e2e)', () => {
  let app: INestApplication;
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
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/auth/register (POST)', () => {
    it('should register a new user and return user data', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
          name: 'Test User',
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('email', 'test@example.com');
      expect(response.body).toHaveProperty('name', 'Test User');
      expect(response.body).toHaveProperty('role', 'OWNER');
      expect(response.body).not.toHaveProperty('passwordHash');
      expect(database.tenants[0].name).toBe('Revenda de Test User');
    });

    it('should return 409 if email already exists', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
          name: 'Test User',
        })
        .expect(409);
    });

    it('should return 400 if email is invalid', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'invalid-email',
          password: 'password123',
          name: 'Test User',
        })
        .expect(400);
    });

    it('should return 400 if password too short', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test2@example.com',
          password: '123',
          name: 'Test User',
        })
        .expect(400);
    });
  });

  describe('/auth/login (POST)', () => {
    it('should login with valid credentials and return JWT', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123',
        })
        .expect(200);

      expect(response.body).toHaveProperty('access_token');
      expect(typeof response.body.access_token).toBe('string');
    });

    it('should return 401 for invalid email', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'wrong@example.com',
          password: 'password123',
        })
        .expect(401);
    });

    it('should return 401 for invalid password', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword',
        })
        .expect(401);
    });
  });

  describe('/auth/me (GET)', () => {
    let accessToken: string;

    beforeAll(async () => {
      const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
        email: 'test@example.com',
        password: 'password123',
      });

      accessToken = loginResponse.body.access_token;
    });

    it('should return user data when valid token is provided', async () => {
      const response = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('email', 'test@example.com');
      expect(response.body).toHaveProperty('name', 'Test User');
      expect(response.body).toHaveProperty('role', 'OWNER');
      expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('should return 401 when no token is provided', async () => {
      await request(app.getHttpServer()).get('/auth/me').expect(401);
    });

    it('should return 401 when invalid token is provided', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', 'Bearer invalidtoken')
        .expect(401);
    });
  });

  describe('/auth/merchants and /auth/merchant/switch', () => {
    let accessToken: string;
    let userId: string;
    let defaultTenantId: string;

    beforeAll(async () => {
      const loginResponse = await request(app.getHttpServer()).post('/auth/login').send({
        email: 'test@example.com',
        password: 'password123',
      });
      accessToken = loginResponse.body.access_token;
      const profileResponse = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);
      userId = profileResponse.body.id;
      defaultTenantId = profileResponse.body.tenantId;
    });

    it('lists only active merchant memberships for the authenticated user', async () => {
      const response = await request(app.getHttpServer())
        .get('/auth/merchants')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({
        idSeller: defaultTenantId,
        isCurrent: true,
        role: 'OWNER',
      });
    });

    it('switches only to a merchant linked to the user and activates its membership role', async () => {
      const otherTenant = await database.tenant.create({
        data: { name: 'Second Store', slug: 'second-store' },
      });
      await database.tenantMembership.create({
        data: { userId, tenantId: otherTenant.id, role: 'ADMIN', isActive: true },
      });

      const switchResponse = await request(app.getHttpServer())
        .post('/auth/merchant/switch')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ idSeller: otherTenant.id })
        .expect(200);

      const profile = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${switchResponse.body.access_token}`)
        .expect(200);

      expect(profile.body).toMatchObject({ tenantId: otherTenant.id, idSeller: otherTenant.id, role: 'ADMIN' });
    });

    it('rejects switching to a merchant without a membership', async () => {
      const unlinkedTenant = await database.tenant.create({
        data: { name: 'Unlinked Store', slug: 'unlinked-store' },
      });

      await request(app.getHttpServer())
        .post('/auth/merchant/switch')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ idSeller: unlinkedTenant.id })
        .expect(401);
    });
  });
});
