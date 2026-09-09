import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { BffAuthGuard } from '../src/modules/bff/bff-auth.guard';

describe('BffAuthGuard', () => {
  const guard = new BffAuthGuard();

  it('accepts bearer authentication at the BFF boundary', () => {
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ headers: { authorization: 'Bearer token' } }),
      }),
    } as ExecutionContext;

    expect(guard.canActivate(context)).toBe(true);
  });

  it('rejects requests without bearer authentication', () => {
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ headers: {} }),
      }),
    } as ExecutionContext;

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });
});
