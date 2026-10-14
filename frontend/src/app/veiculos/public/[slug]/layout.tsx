import type { Metadata } from 'next';

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/slug/${slug}`);
    if (!response.ok) throw new Error('Vehicle unavailable');
    const vehicle = await response.json();
    const title = `${vehicle.brand} ${vehicle.model} ${vehicle.version ?? ''} ${vehicle.year}`.trim();
    const description = vehicle.description || `${title} à venda.`;
    const images = vehicle.mediaUrls?.length ? vehicle.mediaUrls : ['/default-vehicle.jpg'];
    return {
      title,
      description,
      openGraph: { title, description, images, locale: 'pt_BR', type: 'product' },
      twitter: { card: 'summary_large_image', title, description, images },
    };
  } catch {
    return { title: 'Veículo não encontrado', description: 'O veículo solicitado não foi encontrado.' };
  }
}

export default function PublicVehicleLayout({ children }: { children: React.ReactNode }) {
  return children;
}