import { BadGatewayException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { BffService } from '../src/modules/bff/bff.service';

describe('BffService', () => {
  it('aggregates dashboard data from the API and forwards authorization', async () => {
    const responses: Record<string, unknown> = {
      '/auth/me': { id: 'user-1', name: 'Owner', email: 'owner@example.com', role: 'OWNER' },
      '/vehicles?page=1&limit=1': { total: 12 },
      '/vehicles?page=1&limit=1&status=AVAILABLE': { total: 8 },
      '/vehicles?page=1&limit=1&status=SOLD': { total: 3 },
      '/campaigns': [{ status: 'PUBLISHED' }, { status: 'DRAFT' }],
      '/marketplace-publications': [
        { status: 'PUBLISHED' },
        { status: 'FAILED' },
        { status: 'SYNCING' },
      ],
    };
    const get = jest
      .fn()
      .mockImplementation((url: string, config: { headers: { Authorization: string } }) => {
        const path = url.replace('http://api.test', '');
        expect(config.headers.Authorization).toBe('Bearer token');
        return of({ data: responses[path] });
      });
    const http = { get };
    const config = {
      get: jest.fn().mockReturnValue('http://api.test'),
    } as unknown as ConfigService;
    const service = new BffService(http as never, config);

    await expect(service.getDashboard('Bearer token')).resolves.toEqual({
      user: responses['/auth/me'],
      vehicles: { total: 12, available: 8, sold: 3 },
      campaigns: { total: 2, published: 1 },
      marketplaces: { total: 3, published: 1, failed: 1, syncing: 1 },
    });
    expect(get).toHaveBeenCalledTimes(6);
  });

  it('converts upstream failures into a BFF gateway error', async () => {
    const http = { get: jest.fn().mockReturnValue(throwError(() => new Error('API down'))) };
    const config = {
      get: jest.fn().mockReturnValue('http://api.test'),
    } as unknown as ConfigService;
    const service = new BffService(http as never, config);

    await expect(service.getDashboard('Bearer token')).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('forwards the optional FIPE token and caches catalog responses', async () => {
    const brands = [{ code: '1', name: 'Acme' }];
    const get = jest.fn().mockReturnValue(of({ data: brands }));
    const http = { get };
    const config = {
      get: jest.fn((key: string) => ({
        API_BASE_URL: 'http://api.test',
        FIPE_API_BASE_URL: 'https://fipe.test/api/v2',
        FIPE_API_TOKEN: 'server-token',
      })[key]),
    } as unknown as ConfigService;
    const service = new BffService(http as never, config);

    await expect(service.getFipeCarBrands()).resolves.toEqual(brands);
    await expect(service.getFipeCarBrands()).resolves.toEqual(brands);

    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('https://fipe.test/api/v2/cars/brands', {
      timeout: 10000,
      headers: { 'X-Subscription-Token': 'server-token' },
    });
  });

  it('does not send a FIPE token when none is configured', async () => {
    const get = jest.fn().mockReturnValue(of({ data: [] }));
    const http = { get };
    const config = {
      get: jest.fn((key: string) => key === 'FIPE_API_BASE_URL' ? 'https://fipe.test/api/v2' : undefined),
    } as unknown as ConfigService;
    const service = new BffService(http as never, config);

    await service.getFipeCarBrands();

    expect(get).toHaveBeenCalledWith('https://fipe.test/api/v2/cars/brands', {
      timeout: 10000,
      headers: {},
    });
  });
});
