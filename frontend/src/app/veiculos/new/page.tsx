'use client';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { useRouter } from 'next/navigation';
import { VehicleCreateWorkspace, type VehicleCreateData } from '@/components/vehicles/VehicleCreateWorkspace';

export default function NewVehiclePage() {
  const { fetch: authFetch } = useAuth();
  const router = useRouter();

  const handleSubmit = async (data: VehicleCreateData, files: File[]) => {
    const requestBody = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== null && value !== undefined) requestBody.append(key, String(value));
    });
    files.forEach((file) => requestBody.append('files', file));

    const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles`, {
      method: 'POST',
      body: requestBody,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const message = Array.isArray(errorData.message)
        ? errorData.message.join('; ')
        : errorData.message;
      throw new Error(message || 'Não foi possível salvar o veículo.');
    }

    router.push('/veiculos');
  };

  return (
    <DashboardLayout>
      <VehicleCreateWorkspace onSubmit={handleSubmit} onCancel={() => router.push('/veiculos')} />
    </DashboardLayout>
  );
}