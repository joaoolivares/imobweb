import type { Metadata } from 'next';

type CampaignLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: CampaignLayoutProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns/${id}`, {
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) throw new Error('Failed to fetch campaign');
    const campaign = await response.json();
    const description = `Campanha de ${new Date(campaign.startAt).toLocaleDateString('pt-BR')} a ${new Date(campaign.endAt).toLocaleDateString('pt-BR')}`;
    const image = campaign.coverImage || '/default-campaign.jpg';
    return {
      title: campaign.name,
      description,
      openGraph: { title: campaign.name, description, images: [{ url: image }], locale: 'pt_BR', type: 'website' },
      twitter: { card: 'summary_large_image', title: campaign.name, description, images: [image] },
    };
  } catch {
    return { title: 'Detalhes da campanha', description: 'Visualize os detalhes da campanha.' };
  }
}

export default function CampaignLayout({ children }: { children: React.ReactNode }) {
  return children;
}