'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/authContext';
import { Role } from '@/lib/role';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  UserX,
  X,
} from 'lucide-react';

export interface UserListItem {
  id: string;
  name: string;
  email: string;
  role: Role;
  tenantId: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  isActive: boolean;
}

interface UsersTableProps {
  users: UserListItem[];
  onRefresh: () => void;
  onUpdateUser: (updated: UserListItem) => void;
  onDeleteUser: (id: string) => void;
  activeBranchName?: string;
}

const ITEMS_PER_PAGE = 8;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (!parts.length || !parts[0]) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarStyle(role: Role) {
  switch (role) {
    case Role.OWNER:
      return 'bg-[#ffdad6] text-[#b70011]';
    case Role.MANAGER:
      return 'bg-purple-100 text-purple-800';
    case Role.SELLER:
      return 'bg-amber-100 text-amber-800';
    case Role.ADMIN:
      return 'bg-blue-100 text-blue-800';
    default:
      return 'bg-[#e0e3e5] text-[#5c403c]';
  }
}

function getRoleBadge(role: Role) {
  switch (role) {
    case Role.OWNER:
      return {
        container: 'bg-cyan-100/70 text-cyan-800',
        dot: 'bg-cyan-600',
        label: 'OWNER',
      };
    case Role.MANAGER:
      return {
        container: 'bg-purple-100/80 text-purple-900',
        dot: 'bg-purple-600',
        label: 'MANAGER',
      };
    case Role.SELLER:
      return {
        container: 'bg-amber-100/80 text-amber-900',
        dot: 'bg-amber-500',
        label: 'SELLER',
      };
    case Role.ADMIN:
      return {
        container: 'bg-blue-100/80 text-blue-900',
        dot: 'bg-blue-600',
        label: 'ADMIN',
      };
    default:
      return {
        container: 'bg-[#eceef0] text-[#5c403c]',
        dot: 'bg-[#5c403c]',
        label: role,
      };
  }
}

function formatUserRoleSubtitle(role: Role, defaultBranch: string) {
  switch (role) {
    case Role.OWNER:
      return `${defaultBranch} · Proprietário`;
    case Role.MANAGER:
      return `${defaultBranch} · Gerente`;
    case Role.SELLER:
      return `${defaultBranch} · Consultor`;
    case Role.ADMIN:
      return `${defaultBranch} · Administrador`;
    default:
      return defaultBranch;
  }
}

export function UsersTable({
  users,
  onRefresh,
  onUpdateUser,
  onDeleteUser,
  activeBranchName = 'Concessionária Matriz',
}: UsersTableProps) {
  const router = useRouter();
  const { fetch: authFetch, user: authUser } = useAuth();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canManage = authUser?.role === Role.OWNER || authUser?.role === Role.ADMIN;

  const handleCopyId = (id: string) => {
    void navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(current => (current === id ? null : current));
    }, 2000);
  };

  const handleToggleStatus = async (user: UserListItem) => {
    if (!canManage) return;
    setTogglingId(user.id);
    const newStatus = !user.isActive;
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: newStatus }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Não foi possível atualizar o status do usuário.');
      }

      const updated = await response.json();
      onUpdateUser(updated);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao alterar status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setDeleting(true);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/${userToDelete.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Não foi possível excluir o usuário.');
      }

      onDeleteUser(userToDelete.id);
      setUserToDelete(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao remover usuário.');
    } finally {
      setDeleting(false);
    }
  };

  // Filter users
  const filteredUsers = users.filter(user => {
    const matchesSearch =
      search.trim() === '' ||
      user.name.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase()) ||
      user.id.toLowerCase().includes(search.toLowerCase());

    const matchesRole = roleFilter === '' || user.role === roleFilter;

    const matchesStatus =
      statusFilter === '' ||
      (statusFilter === 'active' && user.isActive !== false) ||
      (statusFilter === 'inactive' && user.isActive === false);

    return matchesSearch && matchesRole && matchesStatus;
  });

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
  const effectivePage = Math.min(currentPage, totalPages);
  const startIndex = (effectivePage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, filteredUsers.length);
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

  return (
    <>
      <div className="rounded-xl border border-[#e0e3e5] bg-white shadow-sm overflow-hidden flex flex-col">
        {/* Header & Table Filters */}
        <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#e6e8ea] bg-white">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
                Usuários Cadastrados
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#f2f4f6] text-[#5c403c] text-xs font-semibold">
                {filteredUsers.length} {filteredUsers.length === 1 ? 'registrado' : 'registrados'}
              </span>
            </div>
            <p className="text-xs text-[#5c403c] mt-0.5">
              Visualize cargos, datas de concessão e controle acessos à filial matriz.
            </p>
          </div>

          {/* Filter Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search */}
            <div className="relative flex items-center min-w-[240px] flex-1 sm:flex-initial">
              <Search className="absolute left-3 size-4 text-[#5c403c] pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Buscar por nome, email ou ID..."
                className="w-full h-10 pl-9 pr-8 rounded-lg bg-[#f2f4f6] text-sm text-[#191c1e] placeholder:text-[#5c403c]/70 outline-none focus:ring-2 focus:ring-[#b70011]/20 transition-all border border-transparent focus:border-[#b70011]/30"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 text-[#5c403c] hover:text-[#191c1e]"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Filter Role */}
            <div className="relative flex items-center">
              <select
                aria-label="Filtrar por papel"
                value={roleFilter}
                onChange={e => {
                  setRoleFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 pl-3 pr-8 rounded-lg bg-[#f2f4f6] text-[#191c1e] text-xs font-semibold outline-none cursor-pointer hover:bg-[#eceef0] transition-colors border border-transparent focus:border-[#b70011]/30"
              >
                <option value="">Papel: Todos</option>
                <option value={Role.OWNER}>OWNER</option>
                <option value={Role.MANAGER}>MANAGER</option>
                <option value={Role.SELLER}>SELLER</option>
                <option value={Role.ADMIN}>ADMIN</option>
              </select>
            </div>

            {/* Filter Status */}
            <div className="relative flex items-center">
              <select
                aria-label="Filtrar por status"
                value={statusFilter}
                onChange={e => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 pl-3 pr-8 rounded-lg bg-[#f2f4f6] text-[#191c1e] text-xs font-semibold outline-none cursor-pointer hover:bg-[#eceef0] transition-colors border border-transparent focus:border-[#b70011]/30"
              >
                <option value="">Status: Todos</option>
                <option value="active">Ativo</option>
                <option value="inactive">Inativo</option>
              </select>
            </div>

            {/* Refresh / Reset Filters Button */}
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setRoleFilter('');
                setStatusFilter('');
                setCurrentPage(1);
                onRefresh();
              }}
              title="Atualizar lista"
              className="w-10 h-10 rounded-lg bg-[#f2f4f6] flex items-center justify-center text-[#5c403c] hover:text-[#191c1e] hover:bg-[#eceef0] transition-colors"
            >
              <RefreshCw className="size-4" />
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f2f4f6] text-[#5c403c] text-xs font-bold uppercase tracking-wider select-none border-b border-[#e0e3e5]">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Nome</th>
                <th className="py-3 px-4">E-mail</th>
                <th className="py-3 px-4">Papel</th>
                <th className="py-3 px-4">Criado em</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right pr-6">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2f4f6]">
              {paginatedUsers.map(user => {
                const initials = getInitials(user.name);
                const avatarStyle = getAvatarStyle(user.role);
                const badge = getRoleBadge(user.role);
                const isUserActive = user.isActive !== false;
                const shortId =
                  user.id.length > 12 ? `${user.id.slice(0, 8)}...${user.id.slice(-4)}` : user.id;

                return (
                  <tr
                    key={user.id}
                    className={`hover:bg-[#f2f4f6]/60 transition-colors group ${
                      !isUserActive ? 'opacity-75' : ''
                    }`}
                  >
                    {/* ID */}
                    <td className="py-4 px-4 align-middle">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#5c403c] bg-[#f2f4f6] px-2 py-1 rounded w-fit">
                        <span className="tracking-tight truncate max-w-[120px]" title={user.id}>
                          {shortId}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyId(user.id)}
                          className="text-[#5c403c] hover:text-[#b70011] transition-colors"
                          title={copiedId === user.id ? 'ID copiado!' : 'Copiar ID Completo'}
                        >
                          {copiedId === user.id ? (
                            <Check className="size-3 text-emerald-600" />
                          ) : (
                            <Copy className="size-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Nome & Branch */}
                    <td className="py-4 px-4 align-middle">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 shadow-sm ${avatarStyle}`}
                        >
                          {initials}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-semibold text-[#191c1e] truncate">
                            {user.name}
                          </span>
                          <span className="text-xs text-[#5c403c]">
                            {formatUserRoleSubtitle(user.role, activeBranchName)}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="py-4 px-4 align-middle text-sm text-[#5c403c]">
                      {user.email}
                    </td>

                    {/* Papel */}
                    <td className="py-4 px-4 align-middle">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full tracking-wider ${badge.container}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
                        {badge.label}
                      </span>
                    </td>

                    {/* Criado em */}
                    <td className="py-4 px-4 align-middle text-sm text-[#5c403c]">
                      {new Date(user.createdAt).toLocaleDateString('pt-BR')}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4 align-middle text-center">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isUserActive}
                          disabled={!canManage || togglingId === user.id}
                          onChange={() => void handleToggleStatus(user)}
                          className="w-4 h-4 rounded text-[#dc2626] accent-[#dc2626] cursor-pointer disabled:cursor-not-allowed"
                        />
                        <span
                          className={`text-xs font-semibold flex items-center gap-1 ${
                            isUserActive ? 'text-emerald-700' : 'text-[#5c403c]'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isUserActive ? 'bg-emerald-500' : 'bg-[#d8dadc]'
                            }`}
                          ></span>
                          {isUserActive ? 'Ativo' : 'Inativo'}
                        </span>
                      </label>
                    </td>

                    {/* Ações */}
                    <td className="py-4 px-4 align-middle text-right pr-6">
                      <div className="flex items-center justify-end gap-1.5">
                        {canManage && (
                          <>
                            {/* Edit */}
                            <button
                              type="button"
                              onClick={() => router.push(`/usuarios/${user.id}`)}
                              className="w-8 h-8 rounded-lg bg-[#f2f4f6] hover:bg-[#e6e8ea] flex items-center justify-center text-[#5c403c] hover:text-[#191c1e] transition-colors"
                              title="Editar Usuário"
                            >
                              <Pencil className="size-4" />
                            </button>

                            {/* Activate / Deactivate button */}
                            <button
                              type="button"
                              disabled={togglingId === user.id}
                              onClick={() => void handleToggleStatus(user)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                isUserActive
                                  ? 'bg-[#f2f4f6] hover:bg-[#ffdad6] text-[#5c403c] hover:text-[#93000a]'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                              }`}
                              title={isUserActive ? 'Desativar Acesso' : 'Ativar Acesso'}
                            >
                              {togglingId === user.id
                                ? '...'
                                : isUserActive
                                ? 'Desativar'
                                : 'Ativar'}
                            </button>

                            {/* Delete */}
                            <button
                              type="button"
                              onClick={() => setUserToDelete(user)}
                              className="w-8 h-8 rounded-lg bg-[#f2f4f6] hover:bg-[#ffdad6] hover:text-[#93000a] flex items-center justify-center text-[#5c403c] transition-colors"
                              title="Remover da filial"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {paginatedUsers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#5c403c]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <UserX className="size-8 text-[#916f6b]/50" />
                      <p className="text-sm font-semibold text-[#191c1e]">
                        Nenhum colaborador encontrado
                      </p>
                      <p className="text-xs text-[#5c403c]">
                        Tente ajustar os filtros ou o termo de busca pesquisado.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination Footer */}
        {filteredUsers.length > 0 && (
          <div className="p-4 px-6 bg-[#f2f4f6]/40 border-t border-[#e0e3e5] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-[#5c403c]">
              Exibindo <span className="font-semibold text-[#191c1e]">{startIndex + 1}-{endIndex}</span> de{' '}
              <span className="font-semibold text-[#191c1e]">{filteredUsers.length}</span> usuários
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={effectivePage <= 1}
                className="w-8 h-8 rounded-lg bg-white border border-[#e0e3e5] text-[#5c403c] hover:text-[#191c1e] flex items-center justify-center shadow-sm disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="size-4" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNumber => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setCurrentPage(pageNumber)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center shadow-sm transition-colors ${
                    pageNumber === effectivePage
                      ? 'bg-[#b70011] text-white shadow-[0_2px_8px_rgba(183,0,17,0.3)]'
                      : 'bg-white border border-[#e0e3e5] text-[#191c1e] hover:bg-[#f2f4f6]'
                  }`}
                >
                  {pageNumber}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={effectivePage >= totalPages}
                className="w-8 h-8 rounded-lg bg-white border border-[#e0e3e5] text-[#5c403c] hover:text-[#191c1e] flex items-center justify-center shadow-sm disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191c1e]/40 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-xl border border-[#e0e3e5] bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#ffdad6] text-[#b70011] flex items-center justify-center shrink-0">
                <Trash2 className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
                  Remover colaborador
                </h3>
                <p className="text-xs text-[#5c403c]">Esta ação revoga o acesso imediatamente.</p>
              </div>
            </div>

            <p className="mt-4 text-xs text-[#5c403c] leading-relaxed">
              Tem certeza que deseja remover o usuário{' '}
              <strong className="text-[#191c1e]">{userToDelete.name}</strong> ({userToDelete.email}) da
              revenda? Os dados de histórico serão preservados.
            </p>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 rounded-lg bg-[#f2f4f6] text-xs font-semibold text-[#191c1e] hover:bg-[#e6e8ea] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-lg bg-[#b70011] text-xs font-semibold text-white shadow-sm hover:bg-[#93000b] transition-colors disabled:opacity-60"
              >
                {deleting ? 'Removendo...' : 'Confirmar remoção'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}