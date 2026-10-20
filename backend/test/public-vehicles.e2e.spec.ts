import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { STORAGE_PROVIDER, StorageProvider } from '../src/modules/media/storage-provider';
import { InMemoryPrisma } from './helpers/in-memory-prisma';

const imageBuffer = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

describe('Public vehicles (e2e)', () => {
  let app: INestApplication;
  let ownerToken: string;
  let availableSlug: string;
  let availableVehicleId: string;
  let unavailableSlug: string;

  const storage: StorageProvider = {
    upload: async input => ({ key: input.key, url: `https://storage/${input.key}` }),
    delete: async () => undefined,
    getUrl: async key => `https://storage/${key}`,
  };

  async function createVehicle(status: string, model: string) {
    const response = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        brand: 'Honda',
        model,
        status,
        year: 2024,
        modelYear: 2025,
        mileage: 1000,
        color: 'White',
        fuelType: 'FLEX',
        transmission: 'AUTOMATIC',
        price: 15000000,
      })
      .expect(201);
    return { id: response.body.id as string, slug: response.body.publicSlug as string };
  }

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(new InMemoryPrisma())
      .overrideProvider(STORAGE_PROVIDER)
      .useValue(storage)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })
    );
    await app.init();

    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'public-owner@example.com',
      password: 'password123',
      name: 'Public Owner',
    });
    const login = await request(app.getHttpServer()).post('/auth/login').send({
      email: 'public-owner@example.com',
      password: 'password123',
    });
    ownerToken = login.body.access_token;
    const available = await createVehicle('AVAILABLE', 'Civic');
    availableVehicleId = available.id;
    availableSlug = available.slug;
    unavailableSlug = (await createVehicle('SOLD', 'Accord')).slug;

    await request(app.getHttpServer())
      .post(`/vehicles/${availableVehicleId}/media`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('type', 'FRONT')
      .attach('file', imageBuffer, { filename: 'front.png', contentType: 'image/png' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/vehicles/${availableVehicleId}/media`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('type', 'DOCUMENT')
      .attach('file', imageBuffer, { filename: 'document.png', contentType: 'image/png' })
      .expect(201);
  });

  afterAll(async () => app.close());

  it('returns an available vehicle without authentication or internal fields', async () => {
    const response = await request(app.getHttpServer())
      .get(`/public/vehicles/${availableSlug}`)
      .expect(200);

    expect(response.body).toMatchObject({
      slug: availableSlug,
      brand: 'Honda',
      model: 'Civic',
      year: 2024,
      mileage: 1000,
      price: 15000000,
      characteristics: {
        color: 'White',
        fuelType: 'FLEX',
        transmission: 'AUTOMATIC',
      },
    });
    expect(response.body.photos).toHaveLength(1);
    expect(response.body.photos[0].type).toBe('FRONT');
    expect(response.body).not.toHaveProperty('tenantId');
    expect(response.body).not.toHaveProperty('renavam');
    expect(response.body).not.toHaveProperty('chassis');
    expect(response.body).not.toHaveProperty('licensePlate');

    const prisma = app.get(PrismaService) as unknown as InMemoryPrisma;
    expect(prisma.vehicles.find(vehicle => vehicle.id === availableVehicleId)?.viewCount).toBe(1);
  });

  it('lists available vehicles for a merchant without exposing internal fields', async () => {
    const prisma = app.get(PrismaService) as unknown as InMemoryPrisma;
    const tenantSlug = prisma.tenants[0].slug;

    const response = await request(app.getHttpServer())
      .get(`/public/merchants/${tenantSlug}/vehicles`)
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({
      slug: availableSlug,
      brand: 'Honda',
      model: 'Civic',
      year: 2024,
      price: 15000000,
    });
    expect(response.body[0]).not.toHaveProperty('tenantId');
    expect(response.body[0]).not.toHaveProperty('licensePlate');
    expect(response.body[0].photos).toHaveLength(1);
  });

  it('returns vehicle detail only within its merchant storefront', async () => {
    const prisma = app.get(PrismaService) as unknown as InMemoryPrisma;
    const tenantSlug = prisma.tenants[0].slug;

    const response = await request(app.getHttpServer())
      .get(`/public/merchants/${tenantSlug}/vehicles/${availableSlug}`)
      .expect(200);

    expect(response.body).toMatchObject({ slug: availableSlug, brand: 'Honda', model: 'Civic' });
    expect(response.body).not.toHaveProperty('tenantId');
    await request(app.getHttpServer())
      .get(`/public/merchants/${tenantSlug}/vehicles/${unavailableSlug}`)
      .expect(404);
  });

  it('does not expose unavailable vehicles or unknown slugs', async () => {
    await request(app.getHttpServer()).get(`/public/vehicles/${unavailableSlug}`).expect(404);
    await request(app.getHttpServer()).get('/public/vehicles/does-not-exist').expect(404);
  });

  it('orders the public catalog by views without exposing the view counter', async () => {
    const prisma = app.get(PrismaService) as unknown as InMemoryPrisma;
    const tenantId = prisma.tenants[0].id;
    const popularVehicle = await createVehicle('AVAILABLE', 'Popular Model');

    await prisma.vehicle.update({
      where: { id_tenantId: { id: availableVehicleId, tenantId } },
      data: { viewCount: 42 },
    });
    await prisma.vehicle.update({
      where: { id_tenantId: { id: popularVehicle.id, tenantId } },
      data: { viewCount: 7 },
    });

    const response = await request(app.getHttpServer())
      .get(`/public/merchants/${prisma.tenants[0].slug}/vehicles`)
      .expect(200);

    expect(response.body.map((vehicle: { slug: string }) => vehicle.slug)).toEqual([
      availableSlug,
      popularVehicle.slug,
    ]);
    expect(response.body[0]).not.toHaveProperty('viewCount');
  });
});
