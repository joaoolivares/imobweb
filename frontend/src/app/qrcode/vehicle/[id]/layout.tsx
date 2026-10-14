import type { Metadata } from 'next';

type Props = { children: React.ReactNode; params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/${id}`, {
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) throw new Error('Vehicle unavailable');
    const vehicle = await response.json();
    const title = `QR Code - ${vehicle.brand} ${vehicle.model} ${vehicle.year}`;
    return {
      title,
      description: `QR Code para ${vehicle.brand} ${vehicle.model} ${vehicle.year}`,
      openGraph: { title, description: 'Acesse os detalhes deste veículo', images: [{ url: '/default-vehicle.jpg' }], locale: 'pt_BR', type: 'website' },
      twitter: { card: 'summary', title, images: ['/default-vehicle.jpg'] },
    };
  } catch {
    return { title: 'QR Code do veículo', description: 'Código QR do veículo.' };
  }
}

export default function VehicleQrLayout({ children }: { children: React.ReactNode }) {
  return children;
}