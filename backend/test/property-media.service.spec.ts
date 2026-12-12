import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../src/database/prisma.service';
import { ImageProcessor } from '../src/modules/media/image-processor';
import { MediaService } from '../src/modules/media/media.service';
import { StorageProvider } from '../src/modules/media/storage-provider';

describe('MediaService property photos', () => {
  const db = {
    property: { findFirst: jest.fn() },
    propertyMedia: {
      count: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
    },
  };
  const prisma = db as unknown as PrismaService;
  const storage: jest.Mocked<StorageProvider> = {
    upload: jest.fn(),
    delete: jest.fn(),
    getUrl: jest.fn(),
  };
  const imageProcessor: jest.Mocked<ImageProcessor> = {
    optimize: jest.fn(),
  };
  const service = new MediaService(prisma, storage, imageProcessor);
  const file = {
    buffer: Buffer.from('source image'),
    originalname: 'fachada.jpg',
    mimetype: 'image/jpeg',
    size: 12,
  } as Express.Multer.File;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('stores photos under the requested tenant and property', async () => {
    db.property.findFirst.mockResolvedValue({ id: 'property-a', tenantId: 'tenant-a' });
    db.propertyMedia.count.mockResolvedValue(0);
    db.propertyMedia.findFirst.mockResolvedValue(null);
    imageProcessor.optimize.mockResolvedValue({
      buffer: Buffer.from('optimized image'),
      mimeType: 'image/webp',
      width: 1200,
      height: 800,
    });
    storage.upload.mockResolvedValue({
      key: 'tenants/tenant-a/properties/property-a/photo.webp',
      url: 'https://storage.example/photo.webp',
    });
    db.propertyMedia.create.mockImplementation(async ({ data }) => ({
      id: 'photo-a',
      tenantId: data.tenantId,
      propertyId: data.propertyId,
      position: data.position,
      url: data.url,
      storageKey: data.storageKey,
      filename: data.filename,
      mimeType: data.mimeType,
      size: data.size,
      width: data.width,
      height: data.height,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    }));

    const photos = await service.uploadManyProperties('tenant-a', 'property-a', [file]);

    expect(photos).toHaveLength(1);
    expect(photos[0]).toMatchObject({ propertyId: 'property-a', position: 0 });
    expect(storage.upload).toHaveBeenCalledWith(
      expect.objectContaining({
        key: expect.stringMatching(/^tenants\/tenant-a\/properties\/property-a\/.+\.webp$/),
      })
    );
    expect(db.propertyMedia.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ tenantId: 'tenant-a', propertyId: 'property-a' }),
      })
    );
  });

  it('rejects properties outside the current tenant before storing files', async () => {
    db.property.findFirst.mockResolvedValue(null);

    await expect(
      service.uploadManyProperties('tenant-a', 'property-b', [file])
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it('does not exceed ten photos per property', async () => {
    db.property.findFirst.mockResolvedValue({ id: 'property-a', tenantId: 'tenant-a' });
    db.propertyMedia.count.mockResolvedValue(9);

    await expect(
      service.uploadManyProperties('tenant-a', 'property-a', [file, file])
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(storage.upload).not.toHaveBeenCalled();
  });
});
