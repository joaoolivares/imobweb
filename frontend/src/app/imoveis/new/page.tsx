'use client';

import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { PropertyForm } from '@/components/properties/PropertyForm';
import { useAuth } from '@/lib/authContext';
import type { PropertyInput } from '@/modules/properties/property.types';

export default function NewPropertyPage() {
  const { fetch: authFetch } = useAuth();
  const router = useRouter();

  const handleSubmit = async (data: PropertyInput, photos: File[]) => {
    let requestBody: BodyInit;
    const headers: Record<string, string> = {};
    if (photos.length) {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (value !== null && value !== undefined) formData.append(key, String(value));
      });
      photos.forEach((photo) => formData.append('files', photo));
      requestBody = formData;
    } else {
      headers['Content-Type'] = 'application/json';
      requestBody = JSON.stringify(data);
    }

    const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/properties`, {
      method: 'POST',
      headers,
      body: requestBody,
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = Array.isArray(body.message) ? body.message.join('; ') : body.message;
      throw new Error(message || 'Não foi possível cadastrar o imóvel.');
    }
    router.push('/imoveis');
  };

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-4xl space-y-5 pb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#191c1e]">Novo imóvel</h1>
          <p className="mt-1 text-sm text-[#667085]">Preencha as informações do imóvel para adicioná-lo à carteira.</p>
        </div>
        <PropertyForm onSubmit={handleSubmit} onCancel={() => router.push('/imoveis')} />
      </div>
    </DashboardLayout>
  );
}
