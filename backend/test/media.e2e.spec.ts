import { INestApplication, ServiceUnavailableException, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { mkdtemp, mkdir, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { STORAGE_PROVIDER, StorageProvider } from '../src/modules/media/storage-provider';
import { SupabaseStorageProvider } from '../src/modules/media/supabase-storage.provider';
import { LocalMockStorageProvider } from '../src/modules/media/local-mock-storage.provider';
import { InMemoryPrisma } from './helpers/in-memory-prisma';

const imageBuffer = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

describe('Supabase storage provider', () => {
  const values: Record<string, string> = {
    SUPABASE_URL: 'https://proj.supabase.co/',
    SUPABASE_SERVICE_ROLE_KEY: 'service-key',
    SUPABASE_STORAGE_BUCKET: 'media',
  };
  const makeProvider = (overrides: Record<string, string> = {}) =>
    new SupabaseStorageProvider({ get: (key: string) => ({ ...values, ...overrides })[key] } as unknown as ConfigService);

  afterEach(() => jest.restoreAllMocks());

  it('reports missing configuration as service unavailable', async () => {
    const provider = new SupabaseStorageProvider({ get: () => undefined } as unknown as ConfigService);
    await expect(provider.upload({ key: 'test.webp', body: imageBuffer, contentType: 'image/webp' }))
      .rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('uploads with the service key and returns a public URL', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    const result = await makeProvider().upload({ key: 'tenants/t1/a b.webp', body: imageBuffer, contentType: 'image/webp' });

    expect(fetchMock.mock.calls[0][0]).toBe('https://proj.supabase.co/storage/v1/object/media/tenants/t1/a%20b.webp');
    expect((fetchMock.mock.calls[0][1] as RequestInit).headers).toMatchObject({ Authorization: 'Bearer service-key' });
    expect(result.url).toBe('https://proj.supabase.co/storage/v1/object/public/media/tenants/t1/a%20b.webp');
  });

  it('returns signed URLs for private buckets', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ signedURL: '/object/sign/media/k.webp?token=abc' }), { status: 200 })
    );
    await expect(makeProvider({ SUPABASE_STORAGE_PUBLIC: 'false' }).getUrl('k.webp')).resolves.toBe(
      'https://proj.supabase.co/storage/v1/object/sign/media/k.webp?token=abc'
    );
  });

  it('surfaces upload failures and tolerates 404 on delete', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('boom', { status: 500 }));
    await expect(makeProvider().upload({ key: 'k', body: imageBuffer, contentType: 'image/webp' }))
      .rejects.toBeInstanceOf(ServiceUnavailableException);
    fetchMock.mockResolvedValue(new Response('', { status: 404 }));
    await expect(makeProvider().delete('k')).resolves.toBeUndefined();
  });
});

describe('Local mock media storage', () => {
  it('uploads, resolves, reads, and deletes a mock object', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'revendawebcar-media-'));
    const config = {
      get: (key: string) => key === 'MEDIA_MOCK_STORAGE_DIR' ? directory : key === 'PORT' ? '3001' : undefined,
    };
    const provider = new LocalMockStorageProvider(config as never);
    const key = 'tenants/tenant-1/vehicles/vehicle-1/photo.webp';
    const uploaded = await provider.upload({ key, body: imageBuffer, contentType: 'image/webp' });

    expect(uploaded.url).toBe(`http://localhost:3001/uploads/mock-s3/${key}`);
    expect(await readFile(join(directory, key))).toEqual(imageBuffer);

    await provider.delete(key);
    await expect(readFile(join(directory, key))).rejects.toMatchObject({ code: 'ENOENT' });
    await rm(directory, { recursive: true, force: true });
  });
});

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

  it('uploads a batch of photos to storage and preserves gallery order', async () => {
    const response = await request(app.getHttpServer())
      .post(`/vehicles/${vehicleId}/media/bulk`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('type', 'PHOTO')
      .attach('files', imageBuffer, { filename: 'front.png', contentType: 'image/png' })
      .attach('files', imageBuffer, { filename: 'side.png', contentType: 'image/png' })
      .expect(201);

    expect(response.body).toHaveLength(2);
    expect(response.body[0].position).toBe(0);
    expect(response.body[1].position).toBe(1);
    expect(response.body[0].url).toContain('https://fake-storage/tenants/');

    const vehicleResponse = await request(app.getHttpServer())
      .get(`/vehicles/${vehicleId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(vehicleResponse.body.mediaUrls).toContain(response.body[0].url);
  });

  it('creates a vehicle and stores multipart photos through storage', async () => {
    const response = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('brand', 'Kia')
      .field('model', 'Sportage')
      .field('year', '2024')
      .field('modelYear', '2025')
      .field('mileage', '1000')
      .field('color', 'Prata')
      .field('fuelType', 'FLEX')
      .field('transmission', 'AUTOMATIC')
      .field('price', '18000000')
      .attach('files', imageBuffer, { filename: 'sportage-front.png', contentType: 'image/png' })
      .attach('files', imageBuffer, { filename: 'sportage-side.png', contentType: 'image/png' })
      .expect(201);

    expect(response.body.mediaUrls).toHaveLength(2);
    expect(response.body.mediaUrls[0]).toContain('https://fake-storage/tenants/');
  });

  it('migrates an existing disk-backed photo to storage when loading the gallery', async () => {
    const prisma = app.get(PrismaService) as unknown as InMemoryPrisma;
    const vehicle = prisma.vehicles.find(item => item.id === vehicleId)!;
    const filename = `legacy-${randomUUID()}.png`;
    const uploadDirectory = join(process.cwd(), 'uploads', 'vehicles');
    const localPath = join(uploadDirectory, filename);
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(localPath, imageBuffer);

    const legacyMedia = await prisma.vehicleMedia.create({
      data: {
        tenantId: vehicle.tenantId,
        vehicleId,
        type: 'PHOTO',
        url: `/uploads/vehicles/${filename}`,
        storageKey: filename,
        position: 99,
        filename,
        mimeType: 'image/png',
        size: imageBuffer.length,
        width: null,
        height: null,
      },
    });

    try {
      const response = await request(app.getHttpServer())
        .get(`/vehicles/${vehicleId}/media`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);
      const migrated = response.body.find((item: { id: string }) => item.id === legacyMedia.id);

      expect(migrated.storageKey).toContain(`tenants/${vehicle.tenantId}/vehicles/${vehicleId}/`);
      expect(migrated.url).toContain('https://fake-storage/tenants/');
    } finally {
      await unlink(localPath);
    }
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

    const emptyFileResponse = await request(app.getHttpServer())
      .post(`/vehicles/${vehicleId}/media/bulk`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .attach('files', Buffer.alloc(0), { filename: 'empty.jpg', contentType: 'image/jpeg' })
      .expect(400);
    expect(emptyFileResponse.body.message).toBe('The uploaded file is empty');

    const invalidImageResponse = await request(app.getHttpServer())
      .post(`/vehicles/${vehicleId}/media/bulk`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .attach('files', Buffer.from('not a valid image'), { filename: 'invalid.jpg', contentType: 'image/jpeg' })
      .expect(400);
    expect(invalidImageResponse.body.message).toBe('The uploaded file is not a valid image');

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
