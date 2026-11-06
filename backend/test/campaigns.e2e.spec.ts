import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { STORAGE_PROVIDER, StorageProvider } from '../src/modules/media/storage-provider';
import { InMemoryPrisma } from './helpers/in-memory-prisma';

describe('Campaigns (e2e)', () => {
  let app: INestApplication;
  let ownerToken: string;
  let otherOwnerToken: string;
  let vehicleId: string;
  let campaignId: string;
  let campaignSlug: string;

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
      email: 'campaign-owner@example.com',
      password: 'password123',
      name: 'Campaign Owner',
    });
    ownerToken = await login('campaign-owner@example.com');

    const vehicle = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        brand: 'Toyota',
        model: 'Corolla',
        year: 2024,
        modelYear: 2025,
        mileage: 1000,
        color: 'Black',
        fuelType: 'FLEX',
        transmission: 'AUTOMATIC',
        price: 12000000,
      })
      .expect(201);
    vehicleId = vehicle.body.id;

    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'other-campaign-owner@example.com',
      password: 'password123',
      name: 'Other Campaign Owner',
    });
    otherOwnerToken = await login('other-campaign-owner@example.com');
  });

  afterAll(async () => app.close());

  it('creates a campaign and manages its vehicles', async () => {
    const response = await request(app.getHttpServer())
      .post('/campaigns')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Feirao de Seminovos',
        description: 'Ofertas especiais',
        startAt: '2026-10-01T00:00:00.000Z',
        endAt: '2026-10-31T23:59:59.000Z',
        status: 'PUBLISHED',
      })
      .expect(201);
    campaignId = response.body.id;
    campaignSlug = response.body.slug;
    expect(campaignSlug).toBe('feirao-de-seminovos');

    await request(app.getHttpServer())
      .post(`/campaigns/${campaignId}/vehicles`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ vehicleId })
      .expect(201);

    const campaign = await request(app.getHttpServer())
      .get(`/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(campaign.body.vehicles).toHaveLength(1);
  });

  it('returns the public campaign without authentication', async () => {
    const response = await request(app.getHttpServer())
      .get(`/public/campaigns/${campaignSlug}`)
      .expect(200);
    expect(response.body.name).toBe('Feirao de Seminovos');
    expect(response.body.vehicles[0]).toMatchObject({
      brand: 'Toyota',
      model: 'Corolla',
      price: 12000000,
    });
    expect(response.body).not.toHaveProperty('tenantId');
  });

  it('uploads, replaces and removes a tenant-owned campaign cover', async () => {
      const deleteSpy = jest.spyOn(storage, 'delete');
      const first = await request(app.getHttpServer())
        .post(`/campaigns/${campaignId}/cover`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .attach('file', Buffer.from('first image'), { filename: 'cover.png', contentType: 'image/png' })
        .expect(201);
      expect(first.body.coverImage).toContain(`/campaigns/${campaignId}/`);
      const publicCampaign = await request(app.getHttpServer())
        .get(`/public/campaigns/${campaignSlug}`)
        .expect(200);
      expect(publicCampaign.body.coverImage).toBe(first.body.coverImage);

      await request(app.getHttpServer())
        .post(`/campaigns/${campaignId}/cover`)
        .set('Authorization', `Bearer ${otherOwnerToken}`)
        .attach('file', Buffer.from('image'), { filename: 'cover.png', contentType: 'image/png' })
        .expect(404);
      await request(app.getHttpServer())
        .post(`/campaigns/${campaignId}/cover`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .attach('file', Buffer.from('text'), { filename: 'cover.txt', contentType: 'text/plain' })
        .expect(400);
      await request(app.getHttpServer())
        .post(`/campaigns/${campaignId}/cover`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .attach('file', Buffer.alloc(2 * 1024 * 1024 + 1), { filename: 'large.png', contentType: 'image/png' })
        .expect(413);
      await request(app.getHttpServer())
        .delete(`/campaigns/${campaignId}/cover`)
        .set('Authorization', `Bearer ${otherOwnerToken}`)
        .expect(404);

      const second = await request(app.getHttpServer())
        .post(`/campaigns/${campaignId}/cover`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .attach('file', Buffer.from('second image'), { filename: 'cover.jpg', contentType: 'image/jpeg' })
        .expect(201);
      expect(second.body.coverImage).not.toBe(first.body.coverImage);
      expect(deleteSpy).toHaveBeenCalledWith(first.body.coverImage.replace('https://storage/', ''));

      const removed = await request(app.getHttpServer())
        .delete(`/campaigns/${campaignId}/cover`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);
      expect(removed.body.coverImage).toBeNull();
      expect(deleteSpy).toHaveBeenCalledWith(second.body.coverImage.replace('https://storage/', ''));
      deleteSpy.mockRestore();
    });

  it('isolates campaigns by tenant', async () => {
    await request(app.getHttpServer())
      .get(`/campaigns/${campaignId}`)
      .set('Authorization', `Bearer ${otherOwnerToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .post(`/campaigns/${campaignId}/vehicles`)
      .set('Authorization', `Bearer ${otherOwnerToken}`)
      .send({ vehicleId })
      .expect(404);
  });

  it('rejects invalid dates and hides non-published campaigns publicly', async () => {
    await request(app.getHttpServer())
      .post('/campaigns')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Invalid Campaign',
        startAt: '2026-10-31T00:00:00.000Z',
        endAt: '2026-10-01T00:00:00.000Z',
      })
      .expect(409);

    const draft = await request(app.getHttpServer())
      .post('/campaigns')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Draft Campaign',
        startAt: '2026-11-01T00:00:00.000Z',
        endAt: '2026-11-30T00:00:00.000Z',
      })
      .expect(201);
    await request(app.getHttpServer()).get(`/public/campaigns/${draft.body.slug}`).expect(404);
  });
});
