import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AIProvider, VehicleDescriptionSuggestion, VehicleImageAnalysis } from './ai-provider';

@Injectable()
export class OpenAiProvider implements AIProvider {
  readonly name = 'openai';
  private readonly apiKey: string;
  private readonly model: string;

  constructor(config: ConfigService) {
    this.apiKey = config.get<string>('OPENAI_API_KEY') || '';
    this.model = config.get<string>('OPENAI_MODEL') || 'gpt-4o-mini';
  }

  async analyzeVehicleImages(input: { imageUrls: string[] }): Promise<VehicleImageAnalysis> {
    const content = [
      {
        type: 'text',
        text: 'Analyze only visible vehicle information. Return strict JSON with confidence from 0 to 1 and needsReview true when confidence is below 0.8. Never guess.',
      },
      ...input.imageUrls.map(url => ({ type: 'image_url', image_url: { url } })),
    ];
    return this.request<VehicleImageAnalysis>(content);
  }

  async generateVehicleDescription(input: {
    vehicle: Record<string, unknown>;
    analysis?: VehicleImageAnalysis;
  }): Promise<VehicleDescriptionSuggestion> {
    const content = [
      {
        type: 'text',
        text: `Create a factual commercial description using only these confirmed vehicle fields and analysis. Never invent details. Return strict JSON with description {value, confidence, needsReview}. Vehicle: ${JSON.stringify(input.vehicle)} Analysis: ${JSON.stringify(input.analysis || {})}`,
      },
    ];
    return this.request<VehicleDescriptionSuggestion>(content);
  }

  private async request<T>(content: Array<Record<string, unknown>>): Promise<T> {
    if (!this.apiKey) {
      throw new Error('OPENAI_API_KEY is required when AI_PROVIDER=openai');
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content }],
      }),
    });
    if (!response.ok) {
      throw new Error(`AI provider request failed with status ${response.status}`);
    }
    const body = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const output = body.choices?.[0]?.message?.content;
    if (!output) throw new Error('AI provider returned an empty response');
    return JSON.parse(output) as T;
  }
}
