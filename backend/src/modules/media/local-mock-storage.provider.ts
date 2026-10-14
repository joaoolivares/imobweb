import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { StorageProvider } from './storage-provider';

@Injectable()
export class LocalMockStorageProvider implements StorageProvider {
  private readonly rootDirectory: string;
  private readonly publicBaseUrl: string;

  constructor(config: ConfigService) {
    this.rootDirectory = resolve(
      config.get<string>('MEDIA_MOCK_STORAGE_DIR') || resolve(process.cwd(), 'uploads', 'mock-s3')
    );
    const port = config.get<string>('PORT') || '3000';
    this.publicBaseUrl = (config.get<string>('MEDIA_MOCK_PUBLIC_BASE_URL') || `http://localhost:${port}`).replace(/\/$/, '');
  }

  async upload(input: { key: string; body: Buffer; contentType: string }) {
    const filePath = this.resolveKey(input.key);
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, input.body);
    return { key: input.key, url: await this.getUrl(input.key) };
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(this.resolveKey(key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  async getUrl(key: string): Promise<string> {
    const encodedKey = key.split('/').map(segment => encodeURIComponent(segment)).join('/');
    return `${this.publicBaseUrl}/uploads/mock-s3/${encodedKey}`;
  }

  private resolveKey(key: string): string {
    const filePath = resolve(this.rootDirectory, key);
    const relativePath = relative(this.rootDirectory, filePath);
    if (!relativePath || relativePath.startsWith(`..${sep}`) || relativePath === '..' || isAbsolute(relativePath)) {
      throw new Error('Invalid local media key');
    }
    return filePath;
  }
}
