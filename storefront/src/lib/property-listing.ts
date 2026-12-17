import { parsePropertySearchParams } from '@/components/property-storefront';
import type { PropertySearchParams } from '@/components/property-storefront';
import { getStorefrontLayout, getStorefrontProperties } from './storefront-api';

export async function getPropertyListing(identifier: string, searchParams: PropertySearchParams) {
  const store = await getStorefrontLayout(identifier);
  if (!store) return null;

  const parsed = parsePropertySearchParams(searchParams);
  const listing = await getStorefrontProperties(identifier, parsed.filters);
  return { store, listing, filters: parsed.values };
}
