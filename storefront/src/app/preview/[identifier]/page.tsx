import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { StorefrontLoading } from '@/components/storefront-ui';
import { getStoreMetadata } from '@/lib/storefront-api';

type Props = { params: Promise<{ identifier: string }> };

async function StorePreviewContent({ params }: Props) {
  const { identifier } = await params;
  redirect(`/preview/${encodeURIComponent(identifier)}/imoveis`);
  return null;
}

export default function StorePreviewPage(props: Props) {
  return <Suspense fallback={<StorefrontLoading />}><StorePreviewContent {...props} /></Suspense>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return getStoreMetadata((await params).identifier);
}
