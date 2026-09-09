import { ConflictException } from '@nestjs/common';
import { AiSuggestionKind, AiSuggestionStatus } from '@prisma/client';
import { AiService } from '../src/modules/ai/ai.service';
import { AIProvider } from '../src/modules/ai/ai-provider';

const vehicle = {
  id: 'vehicle-1',
  tenantId: 'tenant-1',
  brand: 'Honda',
  model: 'Civic',
  version: 'Touring',
  year: 2024,
  modelYear: 2025,
  mileage: 1000,
  color: 'White',
  fuelType: 'FLEX',
  transmission: 'AUTOMATIC',
  engine: '1.5',
  doors: 4,
  price: 15000000,
};

function createPrismaMock() {
  const suggestion = {
    id: 'suggestion-1',
    tenantId: 'tenant-1',
    vehicleId: 'vehicle-1',
    kind: AiSuggestionKind.IMAGE_ANALYSIS,
    status: AiSuggestionStatus.PENDING,
    result: {
      brand: { value: 'Honda', confidence: 0.96, needsReview: false },
    },
    provider: 'mock',
    createdAt: new Date(),
    reviewedAt: null,
  };

  return {
    vehicle: {
      findFirst: jest.fn().mockResolvedValue(vehicle),
      update: jest.fn().mockResolvedValue(vehicle),
    },
    vehicleMedia: {
      findMany: jest.fn().mockResolvedValue([{ storageKey: 'vehicle/front.webp' }]),
    },
    vehicleAiSuggestion: {
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([suggestion]),
      create: jest.fn().mockResolvedValue(suggestion),
      update: jest.fn().mockResolvedValue({ ...suggestion, status: AiSuggestionStatus.APPROVED }),
    },
  };
}

describe('AiService', () => {
  it('persists image analysis as a pending suggestion with confidence', async () => {
    const prisma = createPrismaMock();
    const provider: AIProvider = {
      name: 'mock',
      analyzeVehicleImages: jest.fn().mockResolvedValue({
        brand: { value: 'Honda', confidence: 0.96, needsReview: false },
        visualFeatures: [],
      }),
      generateVehicleDescription: jest.fn(),
    };
    const storage = { getUrl: jest.fn().mockResolvedValue('https://storage/image.webp') };
    const service = new AiService(prisma as never, provider, storage);

    const result = await service.analyzeImages('tenant-1', 'vehicle-1');

    expect(result.status).toBe(AiSuggestionStatus.PENDING);
    expect(prisma.vehicleAiSuggestion.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: AiSuggestionStatus.PENDING,
          kind: AiSuggestionKind.IMAGE_ANALYSIS,
        }),
      })
    );
    expect(provider.analyzeVehicleImages).toHaveBeenCalledWith({
      imageUrls: ['https://storage/image.webp'],
    });
  });

  it('generates a description without changing the vehicle', async () => {
    const prisma = createPrismaMock();
    const provider: AIProvider = {
      name: 'mock',
      analyzeVehicleImages: jest.fn(),
      generateVehicleDescription: jest.fn().mockResolvedValue({
        description: { value: 'Honda Civic Touring', confidence: 0.9, needsReview: false },
      }),
    };
    const service = new AiService(prisma as never, provider, { getUrl: jest.fn() });

    await service.generateDescription('tenant-1', 'vehicle-1');

    expect(prisma.vehicle.update).not.toHaveBeenCalled();
    expect(prisma.vehicleAiSuggestion.create).toHaveBeenCalled();
  });

  it('does not overwrite confirmed data without explicit override', async () => {
    const prisma = createPrismaMock();
    prisma.vehicleAiSuggestion.findFirst.mockResolvedValue({
      id: 'suggestion-1',
      tenantId: 'tenant-1',
      vehicleId: 'vehicle-1',
      kind: AiSuggestionKind.IMAGE_ANALYSIS,
      status: AiSuggestionStatus.PENDING,
      result: {
        brand: { value: 'Toyota', confidence: 0.96, needsReview: false },
      },
      provider: 'mock',
      createdAt: new Date(),
      reviewedAt: null,
    });
    const service = new AiService(prisma as never, { name: 'mock' } as AIProvider, {
      getUrl: jest.fn(),
    });

    await expect(
      service.approve('tenant-1', 'vehicle-1', 'suggestion-1', {
        field: 'brand',
        overrideConfirmed: false,
      })
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.vehicle.update).not.toHaveBeenCalled();
  });
});
