import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageProvider } from './storage-provider';

@Injectable()
export class SupabaseStorageProvider implements StorageProvider {
  private readonly baseUrl: string;
  private readonly serviceKey: string;
  private readonly bucket: string;
  private readonly publicBucket: boolean;
  private readonly signedUrlExpiresIn: number;

  constructor(config: ConfigService) {
    this.baseUrl = (config.get<string>('SUPABASE_URL') || '').replace(/\/$/, '');
    this.serviceKey =
      config.get<string>('SUPABASE_SECRET_KEY') || config.get<string>('SUPABASE_SERVICE_ROLE_KEY') || '';
    this.bucket = config.get<string>('SUPABASE_STORAGE_BUCKET') || '';
    this.publicBucket = config.get<string>('SUPABASE_STORAGE_PUBLIC') !== 'false';
    this.signedUrlExpiresIn = Number(config.get<string>('SUPABASE_SIGNED_URL_EXPIRES_IN') || 3600);
  }

  async upload(input: { key: string; body: Buffer; contentType: string }) {
    this.ensureConfigured();
    const response = await fetch(this.objectUrl('object', input.key), {
      method: 'POST',
      headers: {
        ...this.authHeaders(),
        'Content-Type': input.contentType,
        'x-upsert': 'true',
      },
      body: new Uint8Array(input.body),
    });
    await this.assertOk(response, 'upload');
    return { key: input.key, url: await this.getUrl(input.key) };
  }

  async delete(key: string): Promise<void> {
    this.ensureConfigured();
    const response = await fetch(this.objectUrl('object', key), {
      method: 'DELETE',
      headers: this.authHeaders(),
    });
    if (response.status === 404) return;
    await this.assertOk(response, 'delete');
  }

  async getUrl(key: string): Promise<string> {
    this.ensureConfigured();
    if (this.publicBucket) {
      return this.objectUrl('object/public', key);
    }

    const response = await fetch(this.objectUrl('object/sign', key), {
      method: 'POST',
      headers: { ...this.authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: this.signedUrlExpiresIn }),
    });
    await this.assertOk(response, 'sign');
    const { signedURL } = (await response.json()) as { signedURL: string };
    return `${this.baseUrl}/storage/v1${signedURL.startsWith('/') ? '' : '/'}${signedURL}`;
  }

  private objectUrl(action: string, key: string): string {
    const encodedKey = key.split('/').map(segment => encodeURIComponent(segment)).join('/');
    return `${this.baseUrl}/storage/v1/${action}/${encodeURIComponent(this.bucket)}/${encodedKey}`;
  }

  private authHeaders(): Record<string, string> {
    // New sb_secret_* keys are not JWTs, so they must only be sent in the apikey header.
    if (this.serviceKey.startsWith('sb_')) return { apikey: this.serviceKey };
    return { Authorization: `Bearer ${this.serviceKey}`, apikey: this.serviceKey };
  }

  private async assertOk(response: Response, operation: string): Promise<void> {
    if (response.ok) return;
    const detail = await response.text().catch(() => '');
    throw new ServiceUnavailableException(
      `Supabase Storage ${operation} failed (${response.status}): ${detail.slice(0, 200)}`
    );
  }

  private ensureConfigured(): void {
    if (!this.baseUrl || !this.serviceKey || !this.bucket) {
      throw new ServiceUnavailableException(
        "Unable to configure storage: SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_STORAGE_BUCKET are required"
      );
    }
  }
}
