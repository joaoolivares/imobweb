import { ConfigService } from '@nestjs/config';
import { MarketplaceCredentialsCrypto } from '../src/modules/marketplaces/credentials.crypto';

describe('MarketplaceCredentialsCrypto', () => {
  it('encrypts credentials and never stores the plaintext representation', () => {
    const key = Buffer.alloc(32, 7).toString('base64');
    const config = { get: jest.fn().mockReturnValue(key) } as unknown as ConfigService;
    const crypto = new MarketplaceCredentialsCrypto(config);
    const credentials = { apiKey: 'secret-api-key', account: 'dealer-1' };
    const encrypted = crypto.encrypt(credentials);

    expect(encrypted).not.toContain('secret-api-key');
    expect(crypto.decrypt(encrypted)).toEqual(credentials);
  });
});
