'use client';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { UserForm } from '@/components/users/UserForm';

export default function NewUserPage() {
  const { fetch: authFetch } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (data: {
    email: string;
    password: string;
    name: string;
    role: string;
  }) => {
    setLoading(true);
    try {
      const response = await authFetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/users`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create user');
      }

      // After successful creation, go to the user list (or wherever you prefer)
      router.push('/usuarios');
    } catch (err: any) {
      alert(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Novo Usuário</h1>
          <Button type="button" onClick={() => router.push('/usuarios')} variant="ghost">
            Voltar para a lista
          </Button>
        </div>
        <UserForm onSubmit={handleSubmit} />
      </div>
    </DashboardLayout>
  );
}
