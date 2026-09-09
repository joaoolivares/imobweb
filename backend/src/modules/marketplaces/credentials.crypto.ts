import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { MarketplaceCredentials } from './marketplace-provider';

@Injectable()
export class MarketplaceCredentialsCrypto {
  private readonly encodedKey: string;

  constructor(config: ConfigService) {
    this.encodedKey = config.get<string>('MARKETPLACE_CREDENTIALS_KEY') || '';
  }

  encrypt(credentials: MarketplaceCredentials): string {
    const key = this.getKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([
      cipher.update(JSON.stringify(credentials), 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return [iv, authTag, encrypted].map(value => value.toString('base64')).join('.');
  }

  decrypt(value: string): MarketplaceCredentials {
    try {
      const key = this.getKey();
      const [ivEncoded, authTagEncoded, encryptedEncoded] = value.split('.');
      const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivEncoded, 'base64'));
      decipher.setAuthTag(Buffer.from(authTagEncoded, 'base64'));
      return JSON.parse(
        Buffer.concat([
          decipher.update(Buffer.from(encryptedEncoded, 'base64')),
          decipher.final(),
        ]).toString('utf8')
      ) as MarketplaceCredentials;
    } catch {
      throw new BadRequestException('Marketplace credentials could not be decrypted');
    }
  }

  private getKey(): Buffer {
    const key = Buffer.from(this.encodedKey, 'base64');
    if (key.length !== 32) {
      throw new Error('MARKETPLACE_CREDENTIALS_KEY must be a base64-encoded 32-byte key');
    }
    return key;
  }
}
