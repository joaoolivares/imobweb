'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { PropertyForm } from '@/components/properties/PropertyForm';
import { useAuth } from '@/lib/authContext';
import type { PropertyData, PropertyInput } from '@/modules/properties/property.types';

export default function EditPropertyPage() {
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<PropertyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !user) return;
    let cancelled = false;
    const loadProperty = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/properties/${id}`);
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || 'Não foi possível carregar o imóvel.');
        if (!cancelled) setProperty(body as PropertyData);
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Erro ao carregar imóvel.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadProperty();
    return () => { cancelled = true; };
  }, [authFetch, id, user]);

  const handleSubmit = async (data: PropertyInput, photos: File[]) => {
    const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/properties/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = Array.isArray(body.message) ? body.message.join('; ') : body.message;
      throw new Error(message || 'Não foi possível atualizar o imóvel.');
    }
    if (photos.length) {
      const formData = new FormData();
      photos.forEach((photo) => formData.append('files', photo));
      const mediaResponse = await authFetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/properties/${id}/media/bulk`,
        { method: 'POST', body: formData }
      );
      const mediaBody = await mediaResponse.json().catch(() => ({}));
      if (!mediaResponse.ok) {
        const mediaMessage = Array.isArray(mediaBody.message) ? mediaBody.message.join('; ') : mediaBody.message;
        throw new Error(mediaMessage || 'Não foi possível enviar as fotos do imóvel.');
      }
    }
    router.push('/imoveis');
  };

  const removePhoto = async (photoId: string) => {
    const response = await authFetch(
      `${process.env.NEXT_PUBLIC_API_BASE_URL}/properties/${id}/media/${photoId}`,
      { method: 'DELETE' }
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = Array.isArray(body.message) ? body.message.join('; ') : body.message;
      throw new Error(message || 'Não foi possível remover a foto.');
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-4xl space-y-5 pb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#191c1e]">Editar imóvel</h1>
          <p className="mt-1 text-sm text-[#667085]">Atualize as informações deste imóvel.</p>
        </div>
        {loading ? (
          <div role="status" className="grid min-h-48 place-items-center text-sm text-[#59637b]">Carregando imóvel...</div>
        ) : error ? (
          <div role="alert" className="rounded-lg border border-[#f0b8b5] bg-[#fff4f3] p-3 text-sm text-[#93000b]">{error}</div>
        ) : property ? (
          <PropertyForm key={property.id} initialData={property} onSubmit={handleSubmit} onRemovePhoto={removePhoto} onCancel={() => router.push('/imoveis')} />
        ) : (
          <p className="text-sm text-[#667085]">Imóvel não encontrado.</p>
        )}
      </div>
    </DashboardLayout>
  );
}
