import type { Metadata } from 'next';

type Props = { children: React.ReactNode; params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns/${id}`, {
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) throw new Error('Campaign unavailable');
    const campaign = await response.json();
    const title = `QR Code - ${campaign.name}`;
    const image = campaign.coverImage || '/default-campaign.jpg';
    return {
      title,
      description: `QR Code para a campanha ${campaign.name}`,
      openGraph: { title, description: `Acesse a campanha ${campaign.name}`, images: [{ url: image }], locale: 'pt_BR', type: 'website' },
      twitter: { card: 'summary', title, images: [image] },
    };
  } catch {
    return { title: 'QR Code da campanha', description: 'Código QR da campanha.' };
  }
}

export default function CampaignQrLayout({ children }: { children: React.ReactNode }) {
  return children;
}