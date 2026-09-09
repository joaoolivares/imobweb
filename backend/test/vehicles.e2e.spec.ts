import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { InMemoryPrisma } from './helpers/in-memory-prisma';

const vehiclePayload = {
  brand: 'Toyota',
  model: 'Corolla',
  version: 'Altis',
  year: 2024,
  modelYear: 2025,
  mileage: 12000,
  color: 'Black',
  fuelType: 'FLEX',
  transmission: 'AUTOMATIC',
  engine: '2.0',
  doors: 4,
  price: 14500000,
  description: 'Vehicle test',
  licensePlate: 'ABC1D23',
  renavam: '12345678900',
  chassis: '9BWZZZ377VT004251',
};

describe('Vehicles (e2e)', () => {
  let app: INestApplication;
  let ownerToken: string;
  let adminToken: string;
  let sellerToken: string;
  let otherOwnerToken: string;
  let vehicleId: string;

  async function login(email: string) {
    const response = await request(app.getHttpServer()).post('/auth/login').send({
      email,
      password: 'password123',
    });
    return response.body.access_token as string;
  }

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(new InMemoryPrisma())
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })
    );
    await app.init();

    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'vehicle-owner@example.com',
      password: 'password123',
      name: 'Vehicle Owner',
    });
    ownerToken = await login('vehicle-owner@example.com');

    await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        email: 'vehicle-admin@example.com',
        password: 'password123',
        name: 'Vehicle Admin',
        role: 'ADMIN',
      });
    await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        email: 'vehicle-seller@example.com',
        password: 'password123',
        name: 'Vehicle Seller',
        role: 'SELLER',
      });
    adminToken = await login('vehicle-admin@example.com');
    sellerToken = await login('vehicle-seller@example.com');

    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'other-vehicle-owner@example.com',
      password: 'password123',
      name: 'Other Vehicle Owner',
    });
    otherOwnerToken = await login('other-vehicle-owner@example.com');
  });

  afterAll(async () => app.close());

  it('creates and reads a vehicle', async () => {
    const createResponse = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(vehiclePayload)
      .expect(201);

    vehicleId = createResponse.body.id;
    expect(createResponse.body.status).toBe('AVAILABLE');
    expect(createResponse.body).not.toHaveProperty('tenantId', 'arbitrary-tenant');

    await request(app.getHttpServer())
      .get(`/vehicles/${vehicleId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .expect(200);
  });

  it('supports filters, search, sorting and pagination', async () => {
    await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...vehiclePayload,
        model: 'Yaris',
        licensePlate: 'DEF4G56',
        renavam: '22345678900',
        chassis: '9BWZZZ377VT004252',
        price: 9000000,
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get('/vehicles')
      .query({
        brand: 'toyota',
        minPrice: 10000000,
        page: 1,
        limit: 1,
        sortBy: 'price',
        sortOrder: 'desc',
      })
      .set('Authorization', `Bearer ${sellerToken}`)
      .expect(200);

    expect(response.body.total).toBe(1);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.totalPages).toBe(1);
  });

  it('updates and deletes a vehicle with permitted roles', async () => {
    await request(app.getHttpServer())
      .patch(`/vehicles/${vehicleId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ mileage: 13000, status: 'RESERVED' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/vehicles/${vehicleId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('rejects invalid data and seller deletion', async () => {
    await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        ...vehiclePayload,
        year: 1800,
        licensePlate: 'BAD1E11',
        renavam: '32345678900',
        chassis: '9BWZZZ377VT004253',
      })
      .expect(400);

    const createResponse = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        ...vehiclePayload,
        licensePlate: 'GHI7J89',
        renavam: '42345678900',
        chassis: '9BWZZZ377VT004254',
      })
      .expect(201);

    await request(app.getHttpServer())
      .delete(`/vehicles/${createResponse.body.id}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .expect(403);
  });

  it('isolates vehicles between tenants and requires authentication', async () => {
    const isolatedVehicle = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        ...vehiclePayload,
        licensePlate: 'JKL0M12',
        renavam: '52345678900',
        chassis: '9BWZZZ377VT004255',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get(`/vehicles/${isolatedVehicle.body.id}`)
      .set('Authorization', `Bearer ${otherOwnerToken}`)
      .expect(404);
    expect(response.body.statusCode).toBe(404);

    await request(app.getHttpServer()).get('/vehicles').expect(401);
  });
});
