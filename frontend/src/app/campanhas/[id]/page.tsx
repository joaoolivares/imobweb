'use client';

import { useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/utils';

type CampaignStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

interface Campaign {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  startAt: Date;
  endAt: Date;
  status: CampaignStatus;
  coverImage: string | null;
  createdAt: Date;
  updatedAt: Date;
  vehicles: {
    id: string;
    publicSlug: string;
    brand: string;
    model: string;
    version: string | null;
    year: number;
    mileage: number;
    price: number;
  }[];
}

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError('Campaign ID not provided');
      setLoading(false);
      return;
    }

    const fetchCampaign = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns/${id}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch campaign');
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
  }, [id]);

  const handleEdit = () => {
    // In a real app, you'd navigate to an edit page
    // For now, we'll just show an alert
    alert('Edit campaign functionality would go here');
  };

  const handleDelete = async () => {
    if (!window.confirm('Tem certeza que deseja excluir esta campanha? Esta ação não pode ser desfeita.')) {
      return;
    }
    // In a real app, you'd make a DELETE request
    alert('Delete campaign functionality would go here');
  };

  const handleViewQRCode = () => {
    // Navigate to the QR code page for this campaign
    // In a real app, you'd use router.push
    window.open(`/qrcode/campaign/${id}`, '_blank');
  };

  const handleViewPublicPage = () => {
    // Navigate to the public campaign page
    window.open(`/public/campaigns/${campaign?.slug}`, '_blank');
  };

  const statusBadge = {
    DRAFT: 'bg-yellow-100 text-yellow-800',
    PUBLISHED: 'bg-green-100 text-green-800',
    ARCHIVED: 'bg-gray-100 text-gray-800',
  }[campaign?.status as keyof typeof statusBadge] || 'bg-gray-100 text-gray-800';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[20vh]">
        Loading campaign...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-destructive/10 text-destructive border border-destructive rounded-md">
        <p>{error}</p>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="text-center py-12">Campaign not found.</div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="mb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-bold">{campaign.name}</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Campaign running from {new Date(campaign.startAt).toLocaleDateString('pt-BR')} to {new Date(campaign.endAt).toLocaleDateString('pt-BR')}
                </p>
              </div>
              <div className="flex space-x-3">
                <Button
                  onClick={handleEdit}
                  variant="outline"
                >
                  Edit Campaign
                </Button>
                <Button
                  onClick={handleDelete}
                  variant="destructive"
                >
                  Delete Campaign
                </Button>
                <Button
                  onClick={handleViewQRCode}
                  variant="outline"
                >
                  QR Code
                </Button>
                <Button
                  onClick={handleViewPublicPage}
                  variant="outline"
                >
                  View Public Page
                </Button>
              </div>
            </div>
          </div>

          {campaign.coverImage && (
            <div className="mb-6">
              <img
                src={campaign.coverImage}
                alt={`${campaign.name} cover`}
                className="w-full h-48 object-cover rounded-lg"
              />
            </div>
          )}

          {campaign.description && (
            <div className="mb-6">
              <h2 className="text-lg font-bold mb-2">Description</h2>
              <p className="text-gray-600">{campaign.description}</p>
            </div>
          )}

          <div className="mb-6">
            <h2 className="text-lg font-bold mb-2">Campaign Details</h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">Status</p>
                <p className={`text-lg font-semibold px-2 py-0.5 rounded-full ${statusBadge}`}>
                  {campaign.status === 'DRAFT' ? 'Draft' :
                   campaign.status === 'PUBLISHED' ? 'Published' :
                   campaign.status === 'ARCHIVED' ? 'Archived' : campaign.status}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Slug</p>
                <p className="font-mono text-sm">{campaign.slug}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Vehicles</p>
                <p className="text-lg">{campaign.vehicles.length} vehicles</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Created At</p>
                <p className="text-sm text-muted-foreground">
                  {new Date(campaign.createdAt).toLocaleString('pt-BR')}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Updated At</p>
                <p className="text-sm text-muted-foreground">
                  {new Date(campaign.updatedAt).toLocaleString('pt-BR')}
                </p>
              </div>
            </div>
          </div>

          {campaign.vehicles.length > 0 && (
            <div className="mt-6">
              <h2 className="text-lg font-bold mb-4">Vehicles in Campaign</h2>
              <div className="space-y-4">
                {campaign.vehicles.map((vehicle) => (
                  <div key={vehicle.id} className="p-4 border rounded">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 flex items-center justify-center rounded-md bg-gray-200">
                          <span className="text-xs">🚗</span>
                        </div>
                        <div>
                          <h3 className="font-medium">{vehicle.brand} {vehicle.model} {vehicle.version ?? ''}</h3>
                          <p className="text-sm text-muted-foreground">
                            {vehicle.year} • {formatPrice(vehicle.price)}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        #{vehicle.publicSlug}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}