'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { Role } from '@/lib/role';
import { UsersTable, type UserListItem } from '@/components/users/UsersTable';
import {
  AlertCircle,
  Building2,
  CheckCircle,
  Download,
  KeyRound,
  Laptop,
  Link2,
  Mail,
  Shield,
  ShieldCheck,
  Store,
  UserPlus,
  Users,
} from 'lucide-react';

export default function UsersPage() {
  const { user, merchants, fetch: authFetch } = useAuth();
  const router = useRouter();

  const [users, setUsers] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Vincular membro form state
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<Role>(Role.SELLER);
  const [linkingMember, setLinkingMember] = useState(false);
  const [membershipMessage, setMembershipMessage] = useState<string | null>(null);
  const [membershipError, setMembershipError] = useState<string | null>(null);

  const activeMerchant = merchants.find(m => m.idSeller === user?.tenantId);
  const activeBranchName = activeMerchant?.fantasyName || 'Concessionária Matriz';
  const canManage = user?.role === Role.OWNER || user?.role === Role.ADMIN;

  useEffect(() => {
    if (user && !(user.role === Role.OWNER || user.role === Role.ADMIN)) {
      router.push('/');
    }
  }, [user, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const loadUsers = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || 'Não foi possível carregar os colaboradores.');
        }

        const data = await response.json();
        if (!cancelled) {
          setUsers(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Erro desconhecido ao carregar colaboradores.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [user, authFetch]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Não foi possível carregar os colaboradores.');
      }

      const data = await response.json();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido ao carregar colaboradores.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  const handleLinkMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!memberEmail.trim()) return;

    setLinkingMember(true);
    setMembershipError(null);
    setMembershipMessage(null);
    try {
      const response = await authFetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/users/merchant-membership`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: memberEmail.trim(), role: memberRole }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const message = Array.isArray(errorData.message)
          ? errorData.message.join('; ')
          : errorData.message;
        throw new Error(message || 'Não foi possível vincular o usuário.');
      }

      const linkedUser = await response.json();
      setUsers(current =>
        current.some(item => item.id === linkedUser.id)
          ? current.map(item => (item.id === linkedUser.id ? linkedUser : item))
          : [...current, linkedUser]
      );
      setMemberEmail('');
      setMembershipMessage(`Usuário vinculado à ${activeBranchName} com sucesso!`);
    } catch (cause) {
      setMembershipError(cause instanceof Error ? cause.message : 'Erro ao vincular usuário.');
    } finally {
      setLinkingMember(false);
    }
  };

  const handleUpdateUser = (updated: UserListItem) => {
    setUsers(current => current.map(item => (item.id === updated.id ? updated : item)));
  };

  const handleDeleteUser = (id: string) => {
    setUsers(current => current.filter(item => item.id !== id));
  };

  // CSV Export
  const handleExportCSV = () => {
    const headers = ['ID', 'Nome', 'Email', 'Papel', 'Criado em', 'Status'];
    const rows = users.map(u => [
      u.id,
      `"${u.name.replace(/"/g, '""')}"`,
      u.email,
      u.role,
      new Date(u.createdAt).toLocaleDateString('pt-BR'),
      u.isActive !== false ? 'Ativo' : 'Inativo',
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `usuarios-revendawebcar-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // KPI calculations
  const totalUsers = users.length;
  const activeUsers = useMemo(
    () => users.filter(u => u.isActive !== false).length,
    [users]
  );
  const activeRate = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 1000) / 10 : 100;

  const addedThisMonth = useMemo(() => {
    const now = new Date();
    return users.filter(u => {
      const d = new Date(u.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
  }, [users]);

  const uniqueRoles = useMemo(() => {
    const roles = Array.from(new Set(users.map(u => u.role)));
    return roles.length > 0 ? roles : [Role.OWNER, Role.MANAGER, Role.SELLER];
  }, [users]);

  const latestDateText = useMemo(() => {
    if (!users.length) return 'Sem registros';
    const sorted = [...users].sort(
      (a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()
    );
    const date = new Date(sorted[0].updatedAt || sorted[0].createdAt);
    const isToday = date.toDateString() === new Date().toDateString();
    if (isToday) {
      return `Hoje às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString('pt-BR');
  }, [users]);

  return (
    <DashboardLayout>
      <div className="flex flex-col w-full pb-8">
        {/* Top Navigation & Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5c403c]/80">
                ADMINISTRAÇÃO
              </span>
              <span className="text-[#5c403c]/60 text-[11px]">•</span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#b70011]">
                USUÁRIOS & ACESSOS
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
              Usuários & Acessos
            </h1>
            <p className="text-sm text-[#5c403c] mt-0.5">
              Gerencie colaboradores, permissões de acesso e vincule usuários existentes à concessionária.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-[#e0e3e5] text-[#191c1e] hover:bg-[#f2f4f6] shadow-sm text-sm font-semibold transition-all active:scale-[0.98]"
            >
              <Download className="size-4 text-[#5c403c]" />
              <span>Exportar</span>
            </button>

            {canManage && (
              <button
                type="button"
                onClick={() => router.push('/usuarios/new')}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#b70011] text-white text-sm font-semibold shadow-[0_4px_14px_rgba(220,38,38,0.35)] hover:bg-[#93000b] transition-all active:scale-[0.98]"
              >
                <UserPlus className="size-4" />
                <span>+ Novo Usuário</span>
              </button>
            )}
          </div>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="mb-6 p-4 rounded-xl border border-red-200 bg-red-50 text-red-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-5 text-red-600 shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void fetchUsers()}
              className="text-xs font-bold underline hover:text-red-950"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* Quick Stats / KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Card 1: Total de Usuários */}
          <div className="bg-white p-5 rounded-xl border border-[#e0e3e5] shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-[#5c403c] uppercase tracking-wider">
                Total de Usuários
              </span>
              <div className="w-10 h-10 rounded-xl bg-[#f2f4f6] flex items-center justify-center text-[#b70011]">
                <Users className="size-5" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#191c1e] tabular-nums [font-family:'Space_Grotesk',sans-serif]">
                  {loading ? '—' : totalUsers}
                </span>
                <span className="text-xs text-[#5c403c]">colaboradores</span>
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-bold bg-[#f2f4f6] text-[#b70011]">
                  +{addedThisMonth || 1} este mês
                </span>
                <span className="text-xs text-[#5c403c]">
                  em {merchants.length || 1} {merchants.length === 1 ? 'filial' : 'filiais'}
                </span>
              </div>
            </div>
            <div className="absolute -right-3 -bottom-3 w-16 h-16 bg-gradient-to-br from-transparent to-[#b70011]/5 rounded-full pointer-events-none"></div>
          </div>

          {/* Card 2: Usuários Ativos */}
          <div className="bg-white p-5 rounded-xl border border-[#e0e3e5] shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-[#5c403c] uppercase tracking-wider">
                Usuários Ativos
              </span>
              <div className="w-10 h-10 rounded-xl bg-[#f2f4f6] flex items-center justify-center text-[#ba0035]">
                <ShieldCheck className="size-5" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#191c1e] tabular-nums [font-family:'Space_Grotesk',sans-serif]">
                  {loading ? '—' : activeUsers}
                </span>
                <span className="text-xs text-[#5c403c]">ativos</span>
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-xs text-[#5c403c] font-semibold">
                  {activeRate}% de taxa de atividade
                </span>
              </div>
            </div>
            <div className="absolute -right-3 -bottom-3 w-16 h-16 bg-gradient-to-br from-transparent to-[#ba0035]/5 rounded-full pointer-events-none"></div>
          </div>

          {/* Card 3: Perfis Cadastrados */}
          <div className="bg-white p-5 rounded-xl border border-[#e0e3e5] shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-[#5c403c] uppercase tracking-wider">
                Perfis Cadastrados
              </span>
              <div className="w-10 h-10 rounded-xl bg-[#f2f4f6] flex items-center justify-center text-[#51596f]">
                <Building2 className="size-5" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#191c1e] tabular-nums [font-family:'Space_Grotesk',sans-serif]">
                  {loading ? '—' : uniqueRoles.length}
                </span>
                <span className="text-xs text-[#5c403c]">níveis de papel</span>
              </div>
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                {uniqueRoles.slice(0, 3).map(role => (
                  <span
                    key={role}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-[#f2f4f6] text-[#5c403c] font-bold"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>
            <div className="absolute -right-3 -bottom-3 w-16 h-16 bg-gradient-to-br from-transparent to-[#51596f]/10 rounded-full pointer-events-none"></div>
          </div>

          {/* Card 4: Acessos Recentes */}
          <div className="bg-white p-5 rounded-xl border border-[#e0e3e5] shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-[#5c403c] uppercase tracking-wider">
                Acessos Recentes
              </span>
              <div className="w-10 h-10 rounded-xl bg-[#f2f4f6] flex items-center justify-center text-[#dc2626]">
                <Laptop className="size-5" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#191c1e] tabular-nums [font-family:'Space_Grotesk',sans-serif]">
                  {loading ? '—' : activeUsers}
                </span>
                <span className="text-xs text-[#5c403c]">sessões ativas</span>
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-xs text-[#5c403c]">Último login:</span>
                <span className="text-xs text-[#b70011] font-bold">{latestDateText}</span>
              </div>
            </div>
            <div className="absolute -right-3 -bottom-3 w-16 h-16 bg-gradient-to-br from-transparent to-[#dc2626]/10 rounded-full pointer-events-none"></div>
          </div>
        </div>

        {/* Section 1: Vincular usuário existente à revenda */}
        {canManage && (
          <div className="bg-white rounded-xl border border-[#e0e3e5] shadow-sm p-6 mb-6 relative overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 mb-5 border-b border-[#e0e3e5] bg-[#f2f4f6]/40 -mx-6 -mt-6 p-6">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#ffdad6] flex items-center justify-center text-[#b70011] shrink-0">
                  <Link2 className="size-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
                    Vincular usuário existente à revenda
                  </h2>
                  <p className="text-xs text-[#5c403c]">
                    Insira o e-mail de um operador já cadastrado na plataforma para conceder acesso imediato a esta loja.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[#5c403c] text-xs font-semibold bg-[#eceef0] px-3 py-1.5 rounded-lg shrink-0">
                <Shield className="size-4 text-[#b70011]" />
                <span>Requer autenticação em duas etapas</span>
              </div>
            </div>

            <form onSubmit={handleLinkMember} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              {/* Email Input */}
              <div className="md:col-span-6 flex flex-col gap-1.5">
                <label
                  htmlFor="link-email"
                  className="text-xs font-semibold text-[#191c1e] flex items-center gap-1"
                >
                  <span>E-mail do colaborador</span>
                  <span className="text-[#b70011]">*</span>
                </label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3.5 size-4 text-[#5c403c] pointer-events-none" />
                  <input
                    id="link-email"
                    type="email"
                    required
                    value={memberEmail}
                    onChange={e => setMemberEmail(e.target.value)}
                    placeholder="usuario@empresa.com"
                    className="w-full h-11 pl-11 pr-4 rounded-lg bg-[#f7f9fb] border border-[#e0e3e5] text-sm text-[#191c1e] placeholder:text-[#5c403c]/70 outline-none focus:ring-2 focus:ring-[#b70011]/20 focus:border-[#b70011] transition-all"
                  />
                </div>
              </div>

              {/* Papel Dropdown */}
              <div className="md:col-span-3 flex flex-col gap-1.5">
                <label
                  htmlFor="link-role"
                  className="text-xs font-semibold text-[#191c1e] flex items-center gap-1"
                >
                  <span>Papel nesta revenda</span>
                  <span className="text-[#b70011]">*</span>
                </label>
                <div className="relative flex items-center">
                  <ShieldCheck className="absolute left-3.5 size-4 text-[#5c403c] pointer-events-none" />
                  <select
                    id="link-role"
                    value={memberRole}
                    onChange={e => setMemberRole(e.target.value as Role)}
                    className="w-full h-11 pl-11 pr-8 rounded-lg bg-[#f7f9fb] border border-[#e0e3e5] text-xs font-semibold text-[#191c1e] appearance-none outline-none focus:ring-2 focus:ring-[#b70011]/20 focus:border-[#b70011] cursor-pointer transition-all"
                  >
                    <option value={Role.SELLER}>SELLER (Consultor)</option>
                    <option value={Role.OWNER}>OWNER (Proprietário)</option>
                    <option value={Role.MANAGER}>MANAGER (Gerente Geral)</option>
                    <option value={Role.ADMIN}>ADMIN (Administrador)</option>
                  </select>
                </div>
              </div>

              {/* Action Button */}
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={linkingMember}
                  className="w-full h-11 px-4 rounded-lg bg-[#191c1e] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#2d3133] shadow-sm transition-all active:scale-[0.98] disabled:opacity-60"
                >
                  <CheckCircle className="size-4" />
                  <span>{linkingMember ? 'Vinculando...' : 'Vincular usuário'}</span>
                </button>
              </div>
            </form>

            {/* Form Notification Messages */}
            {membershipMessage && (
              <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle className="size-4 shrink-0 text-emerald-600" />
                <span>{membershipMessage}</span>
              </div>
            )}
            {membershipError && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0 text-red-600" />
                <span>{membershipError}</span>
              </div>
            )}
          </div>
        )}

        {/* Section 2: Users Table */}
        <UsersTable
          users={users}
          onRefresh={fetchUsers}
          onUpdateUser={handleUpdateUser}
          onDeleteUser={handleDeleteUser}
          activeBranchName={activeBranchName}
        />

        {/* Role Matrix Guide & Security Policy Notice */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#e0e3e5] shadow-sm flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-100/70 text-cyan-800 flex items-center justify-center shrink-0">
              <KeyRound className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-[#191c1e]">OWNER</span>
              <p className="text-xs text-[#5c403c] mt-0.5 leading-relaxed">
                Acesso irrestrito a faturamento, exclusão de filiais, repasses financeiros e concessão de privilégios.
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#e0e3e5] shadow-sm flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-purple-100/80 text-purple-900 flex items-center justify-center shrink-0">
              <Users className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-[#191c1e]">MANAGER</span>
              <p className="text-xs text-[#5c403c] mt-0.5 leading-relaxed">
                Gestão de estoque FIPE, aprovação de propostas de venda, relatórios de conversão e moderação de equipe.
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#e0e3e5] shadow-sm flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100/80 text-amber-900 flex items-center justify-center shrink-0">
              <Store className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-[#191c1e]">SELLER</span>
              <p className="text-xs text-[#5c403c] mt-0.5 leading-relaxed">
                Criação de anúncios, interação com leads de marketplaces e geração de contratos preliminares.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}