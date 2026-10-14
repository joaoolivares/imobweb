'use client';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { useRouter, useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  VehicleCreateWorkspace,
  type VehicleCreateData,
  type VehicleWorkspaceInitialData,
} from '@/components/vehicles/VehicleCreateWorkspace';

export default function EditVehiclePage() {
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const { id: vehicleId } = useParams<{ id: string }>();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [vehicleData, setVehicleData] = useState<VehicleWorkspaceInitialData | null>(null);

  useEffect(() => {
    if (!vehicleId || !user) return;
    const fetchVehicle = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/${vehicleId}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch vehicle');
        }

        const data = await response.json() as VehicleWorkspaceInitialData;
        setVehicleData(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
      } finally {
        setLoading(false);
      }
    };

    fetchVehicle();
  }, [authFetch, user, vehicleId]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">Carregando veículo...</div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="p-4 bg-destructive/10 text-destructive border border-destructive rounded-md">
          <p>{error}</p>
        </div>
      </DashboardLayout>
    );
  }

  if (!vehicleData) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">Veículo não encontrado.</div>
      </DashboardLayout>
    );
  }

  const handleSubmit = async (data: VehicleCreateData, files: File[], firstPhotoPosition: number) => {
    const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/${vehicleId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Não foi possível atualizar o veículo.');
    }

    if (files.length) {
      const photoForm = new FormData();
      files.forEach(file => photoForm.append('files', file));
      photoForm.append('type', 'PHOTO');
      photoForm.append('position', String(firstPhotoPosition));
      const photoResponse = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/${vehicleId}/media/bulk`, {
        method: 'POST',
        body: photoForm,
      });
      if (!photoResponse.ok) {
        const errorData = await photoResponse.json().catch(() => ({}));
        throw new Error(errorData.message || 'Os dados foram atualizados, mas não foi possível enviar as fotos.');
      }
    }

    router.push(`/veiculos/${vehicleId}`);
  };

  return (
    <DashboardLayout>
      <VehicleCreateWorkspace
        key={vehicleId}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/veiculos/${vehicleId}`)}
        initialData={vehicleData}
        isEditing={true}
        vehicleId={vehicleId}
      />
      {error && <div role="alert" className="mt-4 rounded-xl border border-[#f0b8b5] bg-[#fff4f3] p-3 text-sm text-[#93000b]">{error}</div>}
    </DashboardLayout>
  );
}