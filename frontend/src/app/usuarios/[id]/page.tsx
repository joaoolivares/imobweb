'use client';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { useRouter, useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { UserForm } from '@/components/users/UserForm';
import { Button } from '@/components/ui/button';
import { Role } from '@/lib/role';

interface InitialUserData {
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  password?: string;
}

export default function EditUserPage() {
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const userId = params?.id;
  const [loading, setLoading] = useState<boolean>(true);
  const [initialData, setInitialData] = useState<InitialUserData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && !(user.role === Role.OWNER || user.role === Role.ADMIN)) {
      router.push('/');
      return;
    }
  }, [user, router]);

  useEffect(() => {
    if (!userId || !user) return;
    let cancelled = false;

    const fetchUser = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/${userId}`, {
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
        if (!cancelled) {
          setInitialData({
            email: data.email,
            password: '',
            name: data.name,
            role: data.role,
            isActive: data.isActive,
          });
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'An unknown error occurred');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchUser();

    return () => {
      cancelled = true;
    };
  }, [userId, user, authFetch]);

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
    password?: string;
    name: string;
    role: string;
    isActive?: boolean;
  }) => {
    setLoading(true);
    try {
      const updateData: Record<string, unknown> = {
        email: data.email,
        name: data.name,
        role: data.role,
        isActive: data.isActive,
      };
      if (data.password && data.password.trim() !== '') {
        updateData.password = data.password;
      }

      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/${userId}`, {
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
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/${userId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete user');
      }

      router.push('/usuarios');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col w-full pb-8">
        {/* Sub-header / Breadcrumb & Actions Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6">
          <div className="flex flex-col gap-1.5">
            <nav className="flex items-center gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#5c403c]">
                Administração
              </span>
              <span className="text-[#916f6b]">•</span>
              <button
                type="button"
                onClick={() => router.push('/usuarios')}
                className="font-bold uppercase tracking-wider text-[#5c403c] hover:text-[#b70011] transition-colors"
              >
                Usuários & Acessos
              </button>
              <span className="text-[#916f6b]">•</span>
              <span className="font-bold uppercase tracking-wider text-[#b70011]">
                Editar Usuário
              </span>
            </nav>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
              Editar Usuário: {initialData.name}
            </h1>
            <p className="text-sm text-[#5c403c] max-w-2xl">
              Atualize permissões de acesso, credenciais e filiais vinculadas a este colaborador.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push('/usuarios')}
              className="px-4 py-2.5 rounded-lg bg-white border border-[#e0e3e5] text-[#191c1e] hover:bg-[#f2f4f6] text-sm font-semibold transition-all shadow-sm"
            >
              Voltar para a lista
            </button>
            {user && (user.role === Role.OWNER || user.role === Role.ADMIN) ? (
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2.5 rounded-lg bg-[#ffdad6] text-[#93000a] hover:bg-[#ffb4ab] text-sm font-semibold transition-all shadow-sm"
              >
                Excluir Usuário
              </button>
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