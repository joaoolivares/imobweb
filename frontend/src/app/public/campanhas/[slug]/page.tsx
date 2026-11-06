'use client';

import { useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { formatPrice } from '@/lib/utils';

interface CampaignVehicle {
  id: string;
  slug: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  mileage: number;
  price: number;
  photos: Array<{ type: string; url: string; position: number }>;
}

interface CampaignBlock {
  type: string;
  position: number;
  config: Record<string, any>;
}

interface PublicCampaign {
  slug: string;
  name: string;
  description: string | null;
  startAt: Date;
  endAt: Date;
  status: string;
  coverImage: string | null;
  blocks: CampaignBlock[];
  vehicles: CampaignVehicle[];
}

export default function PublicCampaignPage() {
  const { slug } = useParams<{ slug: string }>();
  const [campaign, setCampaign] = useState<PublicCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setError('Campaign slug not provided');
      setLoading(false);
      return;
    }

    const fetchCampaign = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/public/campaigns/${slug}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          if (response.status === 404) {
            setError('Campaign not found or not published');
          } else {
            throw new Error('Failed to fetch campaign');
          }
          return;
        }

        const data = await response.json();
        setCampaign(data);
      } catch (err: any) {
        setError(err?.message ?? 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchCampaign();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[20vh]">
        Loading campaign...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-destructive/10 text-destructive border border-destructive rounded-md text-center">
        <p>{error}</p>
        <p className="mt-2">
          <a href="/" className="text-blue-600 hover:underline">
            Return to homepage
          </a>
        </p>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="p-4 bg-destructive/10 text-destructive border border-destructive rounded-md text-center">
        <p>Campaign not found or not published.</p>
        <p className="mt-2">
          <a href="/" className="text-blue-600 hover:underline">
            Return to homepage
          </a>
        </p>
      </div>
    );
  }

  const renderBlock = (block: CampaignBlock) => {
    switch (block.type) {
      case 'HERO':
        return (
          <div className="mb-8">
            <div className="relative h-64 bg-gray-200 flex items-center justify-center overflow-hidden">
              {/* In a real app, you'd use block.config.backgroundImage */}
              <div className="absolute inset-0 bg-gray-300 opacity-50"></div>
              <div className="relative z-10 text-center text-white">
                <h1 className="text-3xl font-bold">{block.config.title}</h1>
                <p className="text-lg">{block.config.subtitle}</p>
                <a
                  href={block.config.ctaUrl || '#'}
                  className="inline-block mt-4 px-6 py-2 bg-white rounded hover:bg-gray-100"
                >
                  {block.config.ctaText}
                </a>
              </div>
            </div>
          </div>
        );
      case 'TEXTO':
        return (
          <div className="mb-8 p-6 bg-gray-50 rounded-lg">
            <h2 className="text-xl font-bold mb-4">{block.config.title}</h2>
            <p>{block.config.content}</p>
          </div>
        );
      case 'VEÍCULOS':
        return (
          <div className="mb-8">
            <h2 className="text-xl font-bold mb-4">{block.config.title}</h2>
            <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(Math.min(3, ${campaign.vehicles.length}), 1fr)` }}>
              {campaign.vehicles.slice(0, block.config.vehicleCount || 3).map((vehicle) => (
                <div key={vehicle.id} className="border rounded overflow-hidden">
                  <div className="relative h-48 w-full bg-gray-200">
                    {/* Show first photo or placeholder */}
                    {vehicle.photos && vehicle.photos.length > 0 ? (
                      <img
                        src={vehicle.photos[0].url}
                        alt={`${vehicle.brand} ${vehicle.model}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center w-full h-full bg-gray-300">
                        <span className="text-xs text-gray-500">No Image</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold">{vehicle.brand} {vehicle.model} {vehicle.version ?? ''}</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {vehicle.year} • {vehicle.mileage.toLocaleString('pt-BR')} km
                    </p>
                    {block.config.showPrice && (
                      <p className="mt-2 font-semibold">R$ {formatPrice(vehicle.price)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      case 'GRID':
        return (
          <div className="mb-8">
            <h2 className="text-xl font-bold mb-4">Grid Section</h2>
            <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${block.config.columns || 2}, 1fr)` }}>
              {block.config.items.map((item: any, index: number) => (
                <div key={index} className="p-4 border rounded bg-gray-50">
                  {item.content}
                </div>
              ))}
            </div>
          </div>
        );
      case 'BANNER':
        return (
          <div className="mb-8">
            <div className="relative h-32 bg-gray-200 flex items-center justify-center overflow-hidden">
              {/* In a real app, you'd use block.config.backgroundImage */}
              <div className="absolute inset-0 bg-gray-300 opacity-50"></div>
              <div className="relative z-10 text-center text-white">
                <h2 className="text-xl font-bold">{block.config.title}</h2>
                <a
                  href={block.config.buttonUrl || '#'}
                  className="inline-block px-6 py-2 bg-white rounded hover:bg-gray-100"
                >
                  {block.config.buttonText}
                </a>
              </div>
            </div>
          </div>
        );
      case 'CTA':
        return (
          <div className="mb-8 text-center">
            <h2 className="text-xl font-bold mb-4">{block.config.title}</h2>
            <p className="mb-4">{block.config.description}</p>
            <a
              href={block.config.buttonUrl || '#'}
              className="inline-block px-6 py-2 bg-white rounded hover:bg-gray-100"
            >
              {block.config.buttonText}
            </a>
          </div>
        );
      case 'CONTATO':
        return (
          <div className="mb-8 p-6 bg-gray-50 rounded-lg">
            <h2 className="text-xl font-bold mb-4">{block.config.title}</h2>
            <div className="space-y-3">
              <p><strong>Phone:</strong> {block.config.phone}</p>
              <p><strong>Email:</strong> {block.config.email}</p>
              <p><strong>Address:</strong> {block.config.address}</p>
            </div>
          </div>
        );
      case 'FOOTER':
        return (
          <div className="mb-8 text-center border-t pt-6">
            <p className="text-sm text-muted-foreground">{block.config.copyright}</p>
            <div className="mt-4 flex justify-center space-x-4">
              {block.config.links.map((link: any) => (
                <a key={link.url} href={link.url} className="text-sm text-muted-foreground hover:underline">
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {campaign.coverImage && (
          <div role="img" aria-label={`Capa da campanha ${campaign.name}`} className="mb-8 aspect-[2.1/1] w-full rounded-lg bg-cover bg-center" style={{ backgroundImage: `url("${campaign.coverImage}")` }} />
        )}
        {campaign.blocks.map((block, index) => (
          <div key={index}>
            {renderBlock(block)}
          </div>
        ))}
      </div>
    </div>
  );
}