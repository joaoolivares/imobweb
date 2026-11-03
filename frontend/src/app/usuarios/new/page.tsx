'use client';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { UserForm, type UserFormData } from '@/components/users/UserForm';
import { ArrowLeft, ChevronRight, ShieldCheck } from 'lucide-react';

export default function NewUserPage() {
  const { fetch: authFetch } = useAuth();
  const router = useRouter();
  const [globalError, setGlobalError] = useState<string | null>(null);

  const handleSubmit = async (data: UserFormData) => {
    setGlobalError(null);
    const response = await authFetch(
      `${process.env.NEXT_PUBLIC_API_BASE_URL}/users`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          role: data.role,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const message = Array.isArray(errorData.message)
        ? errorData.message.join('; ')
        : errorData.message;
      throw new Error(message || 'Não foi possível cadastrar o usuário.');
    }

    router.push('/usuarios');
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
              <ChevronRight className="size-3 text-[#916f6b]" />
              <button
                type="button"
                onClick={() => router.push('/usuarios')}
                className="font-bold uppercase tracking-wider text-[#5c403c] hover:text-[#b70011] transition-colors"
              >
                Usuários & Acessos
              </button>
              <ChevronRight className="size-3 text-[#916f6b]" />
              <span className="font-bold uppercase tracking-wider text-[#b70011]">
                Novo Usuário
              </span>
            </nav>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
              Novo Usuário
            </h1>
            <p className="text-sm text-[#5c403c] max-w-2xl">
              Cadastre um novo colaborador na plataforma, defina o perfil de acesso e configure credenciais de login para a operação.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push('/usuarios')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-[#e0e3e5] text-[#191c1e] hover:bg-[#f2f4f6] transition-all text-sm font-semibold shadow-sm active:scale-[0.98]"
            >
              <ArrowLeft className="size-4 text-[#5c403c]" />
              <span>Voltar para a lista</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 px-3 py-2 bg-[#f2f4f6] border border-[#e0e3e5] rounded-lg text-xs text-[#5c403c] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#dc2626]"></span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="size-3.5 text-[#b70011]" /> Modo Cadastro Seguro
              </span>
            </div>
          </div>
        </div>

        {globalError && (
          <div className="mb-6 p-4 rounded-xl border border-red-200 bg-red-50 text-red-800 text-sm font-semibold">
            {globalError}
          </div>
        )}

        {/* Form & Matrix split */}
        <UserForm onSubmit={handleSubmit} />
      </div>
    </DashboardLayout>
  );
}
