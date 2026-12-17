import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { PropertyStorefront } from '@/components/property-storefront';
import type { PropertySearchParams } from '@/components/property-storefront';
import { StorefrontLoading } from '@/components/storefront-ui';
import { getPropertyListing } from '@/lib/property-listing';
import { getStoreMetadata } from '@/lib/storefront-api';

type Props = {
  params: Promise<{ identifier: string }>;
  searchParams: Promise<PropertySearchParams>;
};

async function PreviewPropertiesContent({ params, searchParams }: Props) {
  const [{ identifier }, query] = await Promise.all([params, searchParams]);
  const listing = await getPropertyListing(identifier, query);
  if (!listing) notFound();
  const basePath = `/preview/${encodeURIComponent(identifier)}`;

  return (
    <PropertyStorefront
      store={listing.store}
      properties={listing.listing.data}
      total={listing.listing.total}
      page={listing.listing.page}
      totalPages={listing.listing.totalPages}
      filters={listing.filters}
      basePath={basePath}
      searchPath={`${basePath}/imoveis`}
    />
  );
}

export default function PreviewPropertiesPage(props: Props) {
  return <Suspense fallback={<StorefrontLoading />}><PreviewPropertiesContent {...props} /></Suspense>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return getStoreMetadata((await params).identifier);
}
