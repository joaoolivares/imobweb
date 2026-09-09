import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { STORAGE_PROVIDER, StorageProvider } from '../src/modules/media/storage-provider';
import { InMemoryPrisma } from './helpers/in-memory-prisma';

describe('QR codes (e2e)', () => {
  let app: INestApplication;
  let ownerToken: string;
  let otherOwnerToken: string;
  let vehicleId: string;
  let soldVehicleId: string;
  let campaignId: string;
  let draftCampaignId: string;

  const storage: StorageProvider = {
    upload: async input => ({ key: input.key, url: `https://storage/${input.key}` }),
    delete: async () => undefined,
    getUrl: async key => `https://storage/${key}`,
  };

  async function login(email: string) {
    const response = await request(app.getHttpServer()).post('/auth/login').send({
      email,
      password: 'password123',
    });
    return response.body.access_token as string;
  }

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
        price: 10000000,
      })
      .expect(201);
    return response.body.id as string;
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
      email: 'qrcode-owner@example.com',
      password: 'password123',
      name: 'QR Owner',
    });
    ownerToken = await login('qrcode-owner@example.com');
    vehicleId = await createVehicle('AVAILABLE', 'Civic');
    soldVehicleId = await createVehicle('SOLD', 'Accord');

    const published = await request(app.getHttpServer())
      .post('/campaigns')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'QR Feirao',
        startAt: '2026-10-01T00:00:00.000Z',
        endAt: '2026-10-31T23:59:59.000Z',
        status: 'PUBLISHED',
      })
      .expect(201);
    campaignId = published.body.id;

    const draft = await request(app.getHttpServer())
      .post('/campaigns')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'QR Draft',
        startAt: '2026-11-01T00:00:00.000Z',
        endAt: '2026-11-30T23:59:59.000Z',
      })
      .expect(201);
    draftCampaignId = draft.body.id;

    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'other-qrcode-owner@example.com',
      password: 'password123',
      name: 'Other QR Owner',
    });
    otherOwnerToken = await login('other-qrcode-owner@example.com');
  });

  afterAll(async () => app.close());

  it('generates a QR code for an available vehicle', async () => {
    const response = await request(app.getHttpServer())
      .get(`/vehicles/${vehicleId}/qrcode`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(response.body.targetType).toBe('VEHICLE');
    expect(response.body.url).toContain('/public/vehicles/honda-civic');
    expect(response.body.url).not.toContain(vehicleId);
    expect(response.body.imageDataUrl).toMatch(/^data:image\/png;base64,/);
  });

  it('generates a QR code for a published campaign', async () => {
    const response = await request(app.getHttpServer())
      .get(`/campaigns/${campaignId}/qrcode`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(response.body.targetType).toBe('CAMPAIGN');
    expect(response.body.url).toContain('/public/campaigns/qr-feirao');
  });

  it('validates publication, tenant and authentication', async () => {
    await request(app.getHttpServer())
      .get(`/vehicles/${soldVehicleId}/qrcode`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .get(`/campaigns/${draftCampaignId}/qrcode`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(404);
    await request(app.getHttpServer()).get(`/vehicles/${vehicleId}/qrcode`).expect(401);
    await request(app.getHttpServer())
      .get(`/vehicles/${vehicleId}/qrcode`)
      .set('Authorization', `Bearer ${otherOwnerToken}`)
      .expect(404);
  });
});
