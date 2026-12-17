import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { PropertyDetailPage } from '@/components/property-storefront';
import { StorefrontLoading } from '@/components/storefront-ui';
import {
  getStorefrontIdentifierFromRequest,
  getStorefrontPropertyData,
  getStorefrontPropertyMetadata,
} from '@/lib/storefront-api';

type Props = { params: Promise<{ slug: string }> };

async function PublicPropertyContent({ params }: Props) {
  const [{ slug }, identifier] = await Promise.all([
    params,
    getStorefrontIdentifierFromRequest(),
  ]);
  if (!identifier) notFound();
  const data = await getStorefrontPropertyData(identifier, slug);
  if (!data) notFound();

  return (
    <PropertyDetailPage
      key={data.property.slug}
      store={data.store}
      property={data.property}
      relatedProperties={data.relatedProperties}
      basePath=""
    />
  );
}

export default function PublicPropertyPage(props: Props) {
  return <Suspense fallback={<StorefrontLoading />}><PublicPropertyContent {...props} /></Suspense>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, identifier] = await Promise.all([
    params,
    getStorefrontIdentifierFromRequest(),
  ]);
  return identifier
    ? getStorefrontPropertyMetadata(identifier, slug)
    : { title: 'Imóvel não encontrado' };
}
