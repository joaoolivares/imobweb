export const MARKETPLACE_SYNC_QUEUE = Symbol('MARKETPLACE_SYNC_QUEUE');

export interface MarketplaceSyncQueue {
  enqueue<T>(job: () => Promise<T>): Promise<T>;
}

export class InlineMarketplaceSyncQueue implements MarketplaceSyncQueue {
  enqueue<T>(job: () => Promise<T>): Promise<T> {
    return job();
  }
}
