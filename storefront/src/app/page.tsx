import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Showroom, StorefrontLoading, StorefrontPreview } from '@/components/storefront-ui';
import { getStorefrontData, getStorefrontIdentifierFromRequest, getStoreMetadata } from '@/lib/storefront-api';

async function DomainHome() {
  const identifier = await getStorefrontIdentifierFromRequest();
  if (!identifier) return <StorefrontPreview />;

  const data = await getStorefrontData(identifier);
  if (!data) notFound();

  return <Showroom store={data.store} vehicles={data.vehicles} basePath="" />;
}

export default function Home() {
  return <Suspense fallback={<StorefrontLoading />}><DomainHome /></Suspense>;
}

export async function generateMetadata(): Promise<Metadata> {
  return getStoreMetadata(await getStorefrontIdentifierFromRequest());
}
