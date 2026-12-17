import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { PropertyDetailPage } from '@/components/property-storefront';
import { StorefrontLoading } from '@/components/storefront-ui';
import {
  getStorefrontPropertyData,
  getStorefrontPropertyMetadata,
} from '@/lib/storefront-api';

type Props = { params: Promise<{ identifier: string; slug: string }> };

async function PreviewPropertyContent({ params }: Props) {
  const { identifier, slug } = await params;
  const data = await getStorefrontPropertyData(identifier, slug);
  if (!data) notFound();

  return (
    <PropertyDetailPage
      key={data.property.slug}
      store={data.store}
      property={data.property}
      relatedProperties={data.relatedProperties}
      basePath={`/preview/${encodeURIComponent(identifier)}`}
    />
  );
}

export default function PreviewPropertyPage(props: Props) {
  return <Suspense fallback={<StorefrontLoading />}><PreviewPropertyContent {...props} /></Suspense>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { identifier, slug } = await params;
  return getStorefrontPropertyMetadata(identifier, slug);
}
