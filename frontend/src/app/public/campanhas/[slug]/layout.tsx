import type { Metadata } from 'next';

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/public/campaigns/${slug}`);
    if (!response.ok) throw new Error('Campaign unavailable');
    const campaign = await response.json();
    const title = campaign.name as string;
    const description = (campaign.description || 'Detalhes da campanha.') as string;
    const images = campaign.vehicles?.[0]?.photos?.map((photo: { url: string }) => photo.url) ?? ['/default-campaign.jpg'];
    return {
      title,
      description,
      openGraph: { title, description, images, locale: 'pt_BR', type: 'website' },
      twitter: { card: 'summary_large_image', title, description, images },
    };
  } catch {
    return { title: 'Campanha não encontrada', description: 'A campanha solicitada não foi encontrada.' };
  }
}

export default function PublicCampaignLayout({ children }: { children: React.ReactNode }) {
  return children;
}