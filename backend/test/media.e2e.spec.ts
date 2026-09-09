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

class FakeStorageProvider implements StorageProvider {
  deletedKeys: string[] = [];

  async upload(input: { key: string; body: Buffer; contentType: string }) {
    return { key: input.key, url: `https://fake-storage/${input.key}` };
  }

  async delete(key: string): Promise<void> {
    this.deletedKeys.push(key);
  }

  async getUrl(key: string): Promise<string> {
    return `https://fake-storage/${key}`;
  }
}

describe('Vehicle media (e2e)', () => {
  let app: INestApplication;
  let ownerToken: string;
  let otherOwnerToken: string;
  let vehicleId: string;
  let fakeStorage: FakeStorageProvider;

  async function login(email: string) {
    const response = await request(app.getHttpServer()).post('/auth/login').send({
      email,
      password: 'password123',
    });
    return response.body.access_token as string;
  }

  beforeAll(async () => {
    fakeStorage = new FakeStorageProvider();
    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(new InMemoryPrisma())
      .overrideProvider(STORAGE_PROVIDER)
      .useValue(fakeStorage)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })
    );
    await app.init();

    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'media-owner@example.com',
      password: 'password123',
      name: 'Media Owner',
    });
    ownerToken = await login('media-owner@example.com');

    const vehicleResponse = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        brand: 'Honda',
        model: 'Civic',
        year: 2024,
        modelYear: 2025,
        mileage: 1000,
        color: 'White',
        fuelType: 'FLEX',
        transmission: 'AUTOMATIC',
        price: 15000000,
      });
    vehicleId = vehicleResponse.body.id;

    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'other-media-owner@example.com',
      password: 'password123',
      name: 'Other Media Owner',
    });
    otherOwnerToken = await login('other-media-owner@example.com');
  });

  afterAll(async () => app.close());

  it('uploads and lists media ordered by position', async () => {
    const uploadResponse = await request(app.getHttpServer())
      .post(`/vehicles/${vehicleId}/media`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('type', 'FRONT')
      .field('position', '0')
      .attach('file', imageBuffer, { filename: 'front.png', contentType: 'image/png' })
      .expect(201);

    expect(uploadResponse.body.type).toBe('FRONT');
    expect(uploadResponse.body.mimeType).toBe('image/webp');
    expect(uploadResponse.body.storageKey).toContain(`vehicles/${vehicleId}/`);

    const listResponse = await request(app.getHttpServer())
      .get(`/vehicles/${vehicleId}/media`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(listResponse.body).toHaveLength(1);
    expect(listResponse.body[0].position).toBe(0);
  });

  it('updates and deletes media', async () => {
    const uploadResponse = await request(app.getHttpServer())
      .post(`/vehicles/${vehicleId}/media`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('type', 'REAR')
      .field('position', '2')
      .attach('file', imageBuffer, { filename: 'rear.png', contentType: 'image/png' })
      .expect(201);

    const mediaId = uploadResponse.body.id;
    await request(app.getHttpServer())
      .patch(`/vehicles/${vehicleId}/media/${mediaId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ position: 1, type: 'SIDE' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/vehicles/${vehicleId}/media/${mediaId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(fakeStorage.deletedKeys).toHaveLength(1);
  });

  it('rejects invalid files and missing vehicles', async () => {
    await request(app.getHttpServer())
      .post(`/vehicles/${vehicleId}/media`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .attach('file', Buffer.from('not an image'), {
        filename: 'malware.exe',
        contentType: 'application/octet-stream',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/vehicles/00000000-0000-4000-8000-000000000000/media')
      .set('Authorization', `Bearer ${ownerToken}`)
      .attach('file', imageBuffer, { filename: 'missing.png', contentType: 'image/png' })
      .expect(404);
  });

  it('prevents access between tenants and unauthenticated access', async () => {
    await request(app.getHttpServer())
      .get(`/vehicles/${vehicleId}/media`)
      .set('Authorization', `Bearer ${otherOwnerToken}`)
      .expect(404);

    await request(app.getHttpServer()).get(`/vehicles/${vehicleId}/media`).expect(401);
  });
});
