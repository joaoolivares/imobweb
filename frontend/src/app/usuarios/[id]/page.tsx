'use client';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { useRouter, useParam } from 'next/navigation';
import { useState, useEffect } from 'react';
import { UserForm } from '@/components/users/UserForm';
import { Button } from '@/components/ui/button';
import { Role } from '@/lib/role';

export default function EditUserPage() {
  const { user } = useAuth();
  const router = useRouter();
  const userId = useParam('id');
  const [loading, setLoading] = useState<boolean>(true);
  const [initialData, setInitialData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && !(user.role === Role.OWNER || user.role === Role.ADMIN)) {
      router.push('/');
      return;
    }
  }, [user, router]);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await user.fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/${userId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch user');
        }

        const data = await response.json();
        // We don't have the password in the response, so we leave it blank.
        setInitialData({
          email: data.email,
          password: '', // We don't have the password, so we leave it blank for the user to fill if they want to change it.
          name: data.name,
          role: data.role,
          isActive: data.isActive,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchUser();
    }
  }, [userId, user]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">Carregando usuário...</div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="p-4 bg-destructive/10 text-destructive border border-destructive rounded-md">
          <p>{error}</p>
          <Button onClick={() => setError(null)} variant="ghost">
            Dismiss
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  if (!initialData) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">Usuário não encontrado.</div>
      </DashboardLayout>
    );
  }

  const handleSubmit = async (data: {
    email: string;
    password: string;
    name: string;
    role: string;
    isActive: boolean;
  }) => {
    setLoading(true);
    try {
      // If the password is empty, we don't include it in the update request
      const updateData = { ...data };
      if (updateData.password === '') {
        delete updateData.password;
      }

      const response = await user.fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update user');
      }

      // Redirect to the users list
      router.push('/usuarios');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita.')) {
      return;
    }
    setLoading(true);
    try {
      const response = await user.fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/${userId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete user');
      }

      // Redirect to the users list
      router.push('/usuarios');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Editar Usuário</h1>
          <div className="flex items-center gap-2">
            <Button
              href="/usuarios"
              variant="ghost"
              passHref
              legacyBehavior
            >
              Voltar para a lista
            </Button>
            {user.role === Role.OWNER || user.role === Role.ADMIN ? (
              <Button
                onClick={handleDelete}
                variant="destructive"
              >
                Excluir
              </Button>
            ) : null}
          </div>
        </div>
        <UserForm
          onSubmit={handleSubmit}
          initialData={initialData}
          isEditing
          userId={userId}
        />
      </div>
    </DashboardLayout>
  );
}