import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { StorageProvider } from './storage-provider';

@Injectable()
export class S3StorageProvider implements StorageProvider {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly signedUrlExpiresIn: number;
  private readonly publicUrl?: string;

  constructor(config: ConfigService) {
    const region = config.get<string>('AWS_REGION') || 'us-east-1';
    this.bucket = config.get<string>('S3_BUCKET') || '';

    this.client = new S3Client({
      region,
      endpoint: config.get<string>('S3_ENDPOINT') || undefined,
      forcePathStyle: config.get<string>('S3_FORCE_PATH_STYLE') === 'true',
    });
    this.publicUrl = config.get<string>('S3_PUBLIC_URL') || undefined;
    this.signedUrlExpiresIn = Number(config.get<string>('S3_SIGNED_URL_EXPIRES_IN') || 3600);
  }

  async upload(input: { key: string; body: Buffer; contentType: string }) {
    this.ensureConfigured();
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
      })
    );
    return { key: input.key, url: await this.getUrl(input.key) };
  }

  async delete(key: string): Promise<void> {
    this.ensureConfigured();
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  async getUrl(key: string): Promise<string> {
    this.ensureConfigured();
    if (this.publicUrl) {
      return `${this.publicUrl.replace(/\/$/, '')}/${key}`;
    }

    return getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.bucket, Key: key }), {
      expiresIn: this.signedUrlExpiresIn,
    });
  }

  private ensureConfigured(): void {
    if (!this.bucket) {
      throw new ServiceUnavailableException('Vehicle image storage is not configured: S3_BUCKET is missing');
    }
  }
}
