'use client';

import { useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { formatPrice } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export default function PublicVehiclePage() {
  const { slug } = useParams<{ slug: string }>();
  const [vehicle, setVehicle] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setError('Slug do veículo não fornecido');
      setLoading(false);
      return;
    }

    const fetchVehicle = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/slug/${slug}?trackView=true`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch vehicle');
        }

        const data = await response.json();
        setVehicle(data);
      } catch (err: any) {
        setError(err?.message ?? 'Erro desconhecido');
      } finally {
        setLoading(false);
      }
    };

    fetchVehicle();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[20vh]">
        Carregando veículo...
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

  if (!vehicle) {
    return (
      <div className="text-center py-12">Veículo não encontrado.</div>
    );
  }

  const whatsappMessage = encodeURIComponent(
    `Olá, estou interessado no veículo: ${vehicle.brand} ${vehicle.model} ${vehicle.version ?? ''} ${vehicle.year} - R$ ${formatPrice(vehicle.price)}`
  );
  const whatsappUrl = `https://wa.me/5511999999999?text=${whatsappMessage}`;

  return (
    <div className="max-w-md mx-auto p-4">
      <div className="mb-4">
        {vehicle.mediaUrls && vehicle.mediaUrls.length > 0 ? (
          <img
            src={vehicle.mediaUrls[0]}
            alt={`${vehicle.brand} ${vehicle.model}`}
            className="w-full h-48 object-cover rounded"
          />
        ) : (
          <div className="w-full h-48 bg-muted flex items-center justify-center rounded">
            <p className="text-muted-foreground">Sem foto disponível</p>
          </div>
        )}
      </div>

      <h1 className="text-2xl font-bold mb-2">
        {vehicle.brand} {vehicle.model} {vehicle.version ?? ''}
      </h1>
      <p className="text-muted-foreground mb-4">
        {vehicle.year} • {vehicle.transmission} • {vehicle.mileage.toLocaleString()}km
      </p>
      <p className="mb-4">
        <span className="font-bold">R$ {formatPrice(vehicle.price)}</span>
      </p>
      {vehicle.description && (
        <p className="mb-4">{vehicle.description}</p>
      )}
      <div className="flex space-x-3 mb-4">
        <Button
          variant="outline"
          onClick={() => alert('Funcionalidade "Tenho interesse" em desenvolvimento')}
        >
          Tenho interesse
        </Button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-semibold hover:bg-muted"
        >
          WhatsApp
        </a>
      </div>
    </div>
  );
}