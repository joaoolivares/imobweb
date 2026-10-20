import { BadGatewayException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { AxiosRequestConfig } from 'axios';
import { firstValueFrom } from 'rxjs';
import { DashboardResponseDto } from './dto/dashboard.response.dto';

type UserResponse = { id: string; name: string; email: string; role: string };
type VehicleListResponse = { total: number };
type CampaignResponse = { status: string };
type PublicationResponse = { status: string };
type BrandingResponse = Record<string, unknown>;

export interface FipeOption {
  code: string;
  name: string;
}

export interface FipeVehiclePrice {
  brand: string;
  model: string;
  modelYear: number;
  price: string;
  codeFipe: string;
  referenceMonth: string;
  fuel: string;
}

@Injectable()
export class BffService {
  private readonly apiBaseUrl: string;
  private readonly fipeApiBaseUrl: string;
  private readonly fipeApiToken?: string;
  private readonly fipeCache = new Map<string, { expiresAt: number; data: unknown }>();

  constructor(
    private http: HttpService,
    config: ConfigService
  ) {
    this.apiBaseUrl = (config.get<string>('API_BASE_URL') || 'http://localhost:3000').replace(
      /\/$/,
      ''
    );
    this.fipeApiBaseUrl = (config.get<string>('FIPE_API_BASE_URL') || 'https://fipe.parallelum.com.br/api/v2').replace(/\/$/, '');
    this.fipeApiToken = config.get<string>('FIPE_API_TOKEN') || undefined;
  }

  getFipeCarBrands(): Promise<FipeOption[]> {
    return this.getFipe<FipeOption[]>('/cars/brands');
  }

  getFipeCarModels(brandId: string): Promise<FipeOption[]> {
    return this.getFipe<FipeOption[]>(`/cars/brands/${encodeURIComponent(brandId)}/models`);
  }

  getFipeCarYears(brandId: string, modelId: string): Promise<FipeOption[]> {
    return this.getFipe<FipeOption[]>(`/cars/brands/${encodeURIComponent(brandId)}/models/${encodeURIComponent(modelId)}/years`);
  }

  getFipeCarPrice(brandId: string, modelId: string, yearId: string): Promise<FipeVehiclePrice> {
    return this.getFipe<FipeVehiclePrice>(`/cars/brands/${encodeURIComponent(brandId)}/models/${encodeURIComponent(modelId)}/years/${encodeURIComponent(yearId)}`);
  }

  private async getFipe<T>(path: string): Promise<T> {
    const cached = this.fipeCache.get(path);
    if (cached && cached.expiresAt > Date.now()) return cached.data as T;

    try {
      const response = await firstValueFrom(this.http.get<T>(`${this.fipeApiBaseUrl}${path}`, {
        timeout: 10000,
        headers: this.fipeApiToken ? { 'X-Subscription-Token': this.fipeApiToken } : {},
      }));
      this.fipeCache.set(path, { data: response.data, expiresAt: Date.now() + 6 * 60 * 60 * 1000 });
      return response.data;
    } catch {
      throw new BadGatewayException('A API da Tabela FIPE está indisponível no momento.');
    }
  }

  async getDashboard(authorization: string): Promise<DashboardResponseDto> {
    const requestConfig: AxiosRequestConfig = { headers: { Authorization: authorization } };
    try {
      const [user, allVehicles, availableVehicles, soldVehicles, campaigns, publications] =
        await Promise.all([
          this.get<UserResponse>('/auth/me', requestConfig),
          this.get<VehicleListResponse>('/vehicles?page=1&limit=1', requestConfig),
          this.get<VehicleListResponse>('/vehicles?page=1&limit=1&status=AVAILABLE', requestConfig),
          this.get<VehicleListResponse>('/vehicles?page=1&limit=1&status=SOLD', requestConfig),
          this.get<CampaignResponse[]>('/campaigns', requestConfig),
          this.get<PublicationResponse[]>('/marketplace-publications', requestConfig),
        ]);

      return {
        user,
        vehicles: {
          total: allVehicles.total,
          available: availableVehicles.total,
          sold: soldVehicles.total,
        },
        campaigns: {
          total: campaigns.length,
          published: campaigns.filter(campaign => campaign.status === 'PUBLISHED').length,
        },
        marketplaces: {
          total: publications.length,
          published: this.countStatus(publications, 'PUBLISHED'),
          failed: this.countStatus(publications, 'FAILED'),
          syncing: this.countStatus(publications, 'SYNCING'),
        },
      };
    } catch {
      throw new BadGatewayException('Unable to load dashboard data');
    }
  }

  async getBranding(identifier: string): Promise<BrandingResponse> {
    try {
      return await this.get<BrandingResponse>(
        `/public/tenant-settings/${encodeURIComponent(identifier)}`,
        {}
      );
    } catch {
      throw new BadGatewayException('Unable to load tenant branding');
    }
  }

  private async get<T>(path: string, config: AxiosRequestConfig): Promise<T> {
    const response = await firstValueFrom(this.http.get<T>(`${this.apiBaseUrl}${path}`, config));
    return response.data;
  }

  private countStatus(items: Array<{ status: string }>, status: string): number {
    return items.filter(item => item.status === status).length;
  }
}
