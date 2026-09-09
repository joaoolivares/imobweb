export class MarketplaceUnavailableError extends Error {
  constructor(marketplace: string) {
    super(`Marketplace adapter is not configured for ${marketplace}`);
    this.name = 'MarketplaceUnavailableError';
  }
}
