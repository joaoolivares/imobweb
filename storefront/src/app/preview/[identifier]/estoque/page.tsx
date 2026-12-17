import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { StorefrontLoading } from '@/components/storefront-ui';

type Props = { params: Promise<{ identifier: string }> };

async function PreviewInventoryAliasContent({ params }: Props) {
  const { identifier } = await params;
  redirect(`/preview/${encodeURIComponent(identifier)}/imoveis`);
  return null;
}

export default function PreviewInventoryAliasPage(props: Props) {
  return <Suspense fallback={<StorefrontLoading />}><PreviewInventoryAliasContent {...props} /></Suspense>;
}
