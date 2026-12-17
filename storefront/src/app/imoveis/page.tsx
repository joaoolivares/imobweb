import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { PropertyStorefront, PropertySearchParams } from '@/components/property-storefront';
import { StorefrontLoading } from '@/components/storefront-ui';
import { getPropertyListing } from '@/lib/property-listing';
import { getStorefrontIdentifierFromRequest, getStoreMetadata } from '@/lib/storefront-api';

type Props = { searchParams: Promise<PropertySearchParams> };

async function PropertiesContent({ searchParams }: Props) {
  const identifier = await getStorefrontIdentifierFromRequest();
  if (!identifier) notFound();
  const listing = await getPropertyListing(identifier, await searchParams);
  if (!listing) notFound();

  return (
    <PropertyStorefront
      store={listing.store}
      properties={listing.listing.data}
      total={listing.listing.total}
      page={listing.listing.page}
      totalPages={listing.listing.totalPages}
      filters={listing.filters}
      basePath=""
      searchPath="/imoveis"
    />
  );
}

export default function PropertiesPage(props: Props) {
  return <Suspense fallback={<StorefrontLoading />}><PropertiesContent {...props} /></Suspense>;
}

export async function generateMetadata(): Promise<Metadata> {
  return getStoreMetadata(await getStorefrontIdentifierFromRequest());
}
