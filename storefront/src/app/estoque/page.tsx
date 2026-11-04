import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Showroom, StorefrontLoading } from '@/components/storefront-ui';
import { getStorefrontData, getStorefrontIdentifierFromRequest, getStoreMetadata } from '@/lib/storefront-api';

async function DomainInventory() {
  const identifier = await getStorefrontIdentifierFromRequest();
  if (!identifier) notFound();

  const data = await getStorefrontData(identifier);
  if (!data) notFound();

  return <Showroom store={data.store} vehicles={data.vehicles} basePath="" inventoryMode="catalog" />;
}

export default function InventoryPage() {
  return <Suspense fallback={<StorefrontLoading />}><DomainInventory /></Suspense>;
}

export async function generateMetadata(): Promise<Metadata> {
  return getStoreMetadata(await getStorefrontIdentifierFromRequest());
}
