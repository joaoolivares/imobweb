import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { StorefrontLoading, StorefrontVehicleDetail } from '@/components/storefront-ui';
import { getStorefrontIdentifierFromRequest, getStorefrontVehicleData, getStoreMetadata } from '@/lib/storefront-api';

type Props = { params: Promise<{ slug: string }> };

async function DomainVehicleContent({ params }: Props) {
  const [{ slug }, identifier] = await Promise.all([params, getStorefrontIdentifierFromRequest()]);
  if (!identifier) notFound();

  const data = await getStorefrontVehicleData(identifier, slug);
  if (!data) notFound();

  return (
    <StorefrontVehicleDetail
      key={data.vehicle.slug}
      store={data.store}
      vehicle={data.vehicle}
      relatedVehicles={data.relatedVehicles}
      basePath=""
    />
  );
}

export default function VehiclePage({ params }: Props) {
  return <Suspense fallback={<StorefrontLoading />}><DomainVehicleContent params={params} /></Suspense>;
}

export async function generateMetadata(): Promise<Metadata> {
  return getStoreMetadata(await getStorefrontIdentifierFromRequest());
}
