import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { StorefrontLoading, StorefrontVehicleDetail } from '@/components/storefront-ui';
import { getStorefrontVehicleData, getStoreMetadata } from '@/lib/storefront-api';

type Props = { params: Promise<{ identifier: string; slug: string }> };

async function PreviewVehicleContent({ params }: Props) {
  const { identifier, slug } = await params;
  const data = await getStorefrontVehicleData(identifier, slug);
  if (!data) notFound();

  return (
    <StorefrontVehicleDetail
      key={data.vehicle.slug}
      store={data.store}
      vehicle={data.vehicle}
      relatedVehicles={data.relatedVehicles}
      basePath={`/preview/${encodeURIComponent(identifier)}`}
    />
  );
}

export default function PreviewVehiclePage({ params }: Props) {
  return <Suspense fallback={<StorefrontLoading />}><PreviewVehicleContent params={params} /></Suspense>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return getStoreMetadata((await params).identifier);
}
