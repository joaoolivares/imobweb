import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { StorefrontLoading, StorefrontPreview } from '@/components/storefront-ui';
import { getStorefrontIdentifierFromRequest, getStoreMetadata } from '@/lib/storefront-api';

async function DomainHome() {
  const identifier = await getStorefrontIdentifierFromRequest();
  if (!identifier) return <StorefrontPreview />;
  redirect('/imoveis');
}

export default function Home() {
  return <Suspense fallback={<StorefrontLoading />}><DomainHome /></Suspense>;
}

export async function generateMetadata(): Promise<Metadata> {
  return getStoreMetadata(await getStorefrontIdentifierFromRequest());
}
