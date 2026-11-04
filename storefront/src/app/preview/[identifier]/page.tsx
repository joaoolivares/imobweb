import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Showroom, StorefrontLoading } from '@/components/storefront-ui';
import { getStorefrontData, getStoreMetadata } from '@/lib/storefront-api';

type Props = { params: Promise<{ identifier: string }> };

async function StorePreviewContent({ params }: Props) {
  const { identifier } = await params;
  const data = await getStorefrontData(identifier);
  if (!data) notFound();

  return (
    <Showroom
      store={data.store}
      vehicles={data.vehicles}
      basePath={`/preview/${encodeURIComponent(identifier)}`}
    />
  );
}

export default function StorePreviewPage({ params }: Props) {
  return <Suspense fallback={<StorefrontLoading />}><StorePreviewContent params={params} /></Suspense>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return getStoreMetadata((await params).identifier);
}
