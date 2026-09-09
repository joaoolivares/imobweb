export const AI_PROVIDER = Symbol('AI_PROVIDER');

export type ConfidenceValue<T> = {
  value: T;
  confidence: number;
  needsReview: boolean;
};

export type VehicleImageAnalysis = {
  brand?: ConfidenceValue<string>;
  model?: ConfidenceValue<string>;
  version?: ConfidenceValue<string>;
  color?: ConfidenceValue<string>;
  fuelType?: ConfidenceValue<string>;
  transmission?: ConfidenceValue<string>;
  visualFeatures: Array<ConfidenceValue<string>>;
};

export type VehicleDescriptionSuggestion = {
  description: ConfidenceValue<string>;
};

export interface AIProvider {
  readonly name: string;
  analyzeVehicleImages(input: { imageUrls: string[] }): Promise<VehicleImageAnalysis>;
  generateVehicleDescription(input: {
    vehicle: Record<string, unknown>;
    analysis?: VehicleImageAnalysis;
  }): Promise<VehicleDescriptionSuggestion>;
}
