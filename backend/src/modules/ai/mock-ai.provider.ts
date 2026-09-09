import { Injectable } from '@nestjs/common';
import {
  AI_PROVIDER,
  AIProvider,
  VehicleDescriptionSuggestion,
  VehicleImageAnalysis,
} from './ai-provider';

@Injectable()
export class MockAIProvider implements AIProvider {
  readonly name = 'mock';

  async analyzeVehicleImages(_input: { imageUrls: string[] }): Promise<VehicleImageAnalysis> {
    return { visualFeatures: [] };
  }

  async generateVehicleDescription(_input: {
    vehicle: Record<string, unknown>;
    analysis?: VehicleImageAnalysis;
  }): Promise<VehicleDescriptionSuggestion> {
    return {
      description: { value: '', confidence: 0, needsReview: true },
    };
  }
}

export const mockAiProviderToken = AI_PROVIDER;
