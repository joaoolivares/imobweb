'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Check,
  ChevronDown,
  LoaderCircle,
  LayoutDashboard,
  CarFront,
  MessageSquareText,
  ChartNoAxesCombined,
  WalletCards,
  Megaphone,
  ShoppingBag,
  UsersRound,
  Settings,
  LogOut,
  Search as SearchIcon,
  Store,
} from 'lucide-react';
import { useAuth } from '@/lib/authContext';
import { Role } from '@/lib/role';
import { useState } from 'react';
import Image from 'next/image';

const workspaceItems = [
  ['Painel de Controle', LayoutDashboard, '/dashboard'],
  ['Estoque de Veículos', CarFront, '/veiculos'],
  ['Propostas & Leads', MessageSquareText, '/propostas'],
  ['Conversas do chat', MessageSquareText, '/chat'],
] as const;

const channelItems = [
  ['Campanhas', Megaphone, '/campanhas'],
  ['Marketplaces', ShoppingBag, '/marketplaces'],
] as const;

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout, merchants, switchMerchant, createMerchant, switchingMerchant } = useAuth();
  const pathname = usePathname();
  const [merchantPickerOpen, setMerchantPickerOpen] = useState(false);
  const [merchantSearch, setMerchantSearch] = useState('');
  const [merchantError, setMerchantError] = useState<string | null>(null);
  const [newMerchantName, setNewMerchantName] = useState('');
  const [creatingMerchant, setCreatingMerchant] = useState(false);
  const canManageWorkspace = user?.role === Role.OWNER || user?.role === Role.ADMIN;
  const activeMerchant = merchants.find(merchant => merchant.idSeller === user?.tenantId);
  const filteredMerchants = merchants.filter(merchant =>
    `${merchant.name} ${merchant.slug}`.toLowerCase().includes(merchantSearch.toLowerCase())
  );

  const handleMerchantSwitch = async (idSeller: string) => {
    if (idSeller === user?.tenantId) {
      setMerchantPickerOpen(false);
      return;
    }
    setMerchantError(null);
    try {
      await switchMerchant(idSeller);
      setMerchantPickerOpen(false);
      setMerchantSearch('');
      onNavigate?.();
    } catch (error) {
      setMerchantError(error instanceof Error ? error.message : 'Não foi possível trocar de revenda.');
    }
  };

  const handleMerchantCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = newMerchantName.trim();
    if (name.length < 2) {
      setMerchantError('Informe o nome da nova revenda (mínimo 2 caracteres).');
      return;
    }
    setMerchantError(null);
    setCreatingMerchant(true);
    try {
      await createMerchant(name);
      setNewMerchantName('');
      setMerchantPickerOpen(false);
      onNavigate?.();
    } catch (error) {
      setMerchantError(error instanceof Error ? error.message : 'Não foi possível criar a revenda.');
    } finally {
      setCreatingMerchant(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col px-3 pb-4 pt-5">
      <Link href="/dashboard" onClick={onNavigate} className="mb-8 flex px-2">
        <Image
          src="/brand-logo.png"
          alt="RevendaWebCar Gestão"
          width={320}
          height={85}
          priority
          className="h-auto w-full max-w-[220px]"
        />
      </Link>
      <div className="relative mb-5">
        <span className="mb-1.5 block px-2 text-[10px] font-bold uppercase tracking-widest text-[#667085]">Revenda ativa</span>
        <button
          type="button"
          aria-expanded={merchantPickerOpen}
          aria-haspopup="listbox"
          onClick={() => { setMerchantPickerOpen(open => !open); setMerchantError(null); }}
          disabled={switchingMerchant || merchants.length === 0}
          className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-[#dfe3e8] bg-white px-3 py-2 text-left transition hover:border-[#b9c1cc] disabled:opacity-60"
        >
          <Store className="size-4 shrink-0 text-[#b70011]" />
          <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#343a46]">
            {activeMerchant?.name ?? (merchants.length ? 'Selecione uma revenda' : 'Carregando revendas...')}
          </span>
          {switchingMerchant ? <LoaderCircle className="size-4 animate-spin text-[#667085]" /> : <ChevronDown className={`size-4 text-[#667085] transition ${merchantPickerOpen ? 'rotate-180' : ''}`} />}
        </button>
        {merchantPickerOpen && (
          <div className="absolute left-0 right-0 top-full z-[60] mt-2 overflow-hidden rounded-xl border border-[#dfe3e8] bg-white shadow-xl">
            <div className="relative border-b border-[#e8ebef] p-2">
              <SearchIcon className="absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-[#7a8492]" />
              <input
                autoFocus
                value={merchantSearch}
                onChange={(event) => setMerchantSearch(event.target.value)}
                placeholder="Buscar revenda..."
                aria-label="Buscar revenda"
                className="h-9 w-full rounded-lg bg-[#f1f3f5] pl-8 pr-2 text-xs text-[#191c1e] outline-none focus:ring-2 focus:ring-[#dc2626]/15"
              />
            </div>
            <div role="listbox" aria-label="Revendas disponíveis" className="max-h-56 overflow-y-auto p-1.5">
              {filteredMerchants.length ? filteredMerchants.map(merchant => (
                <button
                  key={merchant.idSeller}
                  type="button"
                  role="option"
                  aria-selected={merchant.idSeller === user?.tenantId}
                  disabled={switchingMerchant}
                  onClick={() => void handleMerchantSwitch(merchant.idSeller)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-[#f4f6f8] disabled:opacity-60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-[#343a46]">{merchant.name}</span>
                    <span className="block truncate text-[10px] text-[#7a8492]">{merchant.slug} · {merchant.role}</span>
                  </span>
                  {merchant.idSeller === user?.tenantId && <Check className="size-4 shrink-0 text-[#b70011]" />}
                </button>
              )) : <p className="px-3 py-4 text-center text-xs text-[#667085]">Nenhuma revenda encontrada</p>}
            </div>
            {canManageWorkspace && (
              <form onSubmit={(event) => void handleMerchantCreate(event)} className="flex gap-2 border-t border-[#e8ebef] p-2">
                <input
                  value={newMerchantName}
                  onChange={(event) => setNewMerchantName(event.target.value)}
                  placeholder="Nome da nova revenda"
                  aria-label="Nome da nova revenda"
                  maxLength={80}
                  className="h-9 min-w-0 flex-1 rounded-lg bg-[#f1f3f5] px-2.5 text-xs text-[#191c1e] outline-none focus:ring-2 focus:ring-[#dc2626]/15"
                />
                <button
                  type="submit"
                  disabled={creatingMerchant || switchingMerchant}
                  className="h-9 shrink-0 rounded-lg bg-[#b70011] px-3 text-xs font-semibold text-white transition hover:bg-[#93000b] disabled:opacity-60"
                >
                  {creatingMerchant ? 'Criando...' : '+ Nova'}
                </button>
              </form>
            )}
            {merchantError && <p role="alert" className="border-t border-[#f1c7c4] bg-[#fff4f3] px-3 py-2 text-[11px] text-[#93000b]">{merchantError}</p>}
          </div>
        )}
      </div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto" aria-label="Navegação principal">
        <p className="mb-2 px-3 pt-1 text-[10px] font-bold uppercase tracking-widest text-[#667085]">Workspace</p>
        {workspaceItems.map(([label, Icon, href]) => {
          const path = href.split('#')[0];
          const isActive = href === '/dashboard'
            ? pathname === '/dashboard' || pathname === '/'
            : !href.includes('#') && pathname === path;
          return (
            <Link
              key={label}
              href={href}
              onClick={onNavigate}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${isActive ? 'bg-[#dc2626] text-white shadow-sm' : 'text-[#59637b] hover:bg-[#e4e7eb] hover:text-[#191c1e]'}`}
            >
              <Icon className="size-[18px] shrink-0" />
              <span>{label}</span>
            </Link>
          );
        })}
        <p className="mb-2 mt-6 px-3 pt-1 text-[10px] font-bold uppercase tracking-widest text-[#667085]">Canais</p>
        {channelItems.map(([label, Icon, href]) => (
          <Link key={label} href={href} onClick={onNavigate} aria-current={pathname === href ? 'page' : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${pathname === href ? 'bg-[#dc2626] text-white shadow-sm' : 'text-[#59637b] hover:bg-[#e4e7eb] hover:text-[#191c1e]'}`}>
            <Icon className="size-[18px] shrink-0" />
            <span>{label}</span>
          </Link>
        ))}
        {canManageWorkspace && (
          <>
            <p className="mb-2 mt-6 px-3 pt-1 text-[10px] font-bold uppercase tracking-widest text-[#667085]">Administração</p>
            <Link href="/usuarios" onClick={onNavigate} aria-current={pathname.startsWith('/usuarios') ? 'page' : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${pathname.startsWith('/usuarios') ? 'bg-[#dc2626] text-white shadow-sm' : 'text-[#59637b] hover:bg-[#e4e7eb] hover:text-[#191c1e]'}`}>
              <UsersRound className="size-[18px] shrink-0" />
              <span>Usuários & acessos</span>
            </Link>
            <Link href="/settings" onClick={onNavigate} aria-current={pathname.startsWith('/settings') ? 'page' : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${pathname.startsWith('/settings') ? 'bg-[#dc2626] text-white shadow-sm' : 'text-[#59637b] hover:bg-[#e4e7eb] hover:text-[#191c1e]'}`}>
              <Settings className="size-[18px] shrink-0" />
              <span>Configurações</span>
            </Link>
          </>
        )}
      </nav>
      {user && (
        <div className="mt-4 border-t border-[#dfe3e8] pt-3">
          <Link
            href="#"
            onClick={(event) => {
              event.preventDefault();
              logout();
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-[#59637b] transition hover:bg-[#e4e7eb] hover:text-[#b70011]"
          >
            <LogOut className="size-[18px]" />
            Logout / Sair
          </Link>
          <div className="flex items-center gap-2 px-3 pt-3 text-[10px] font-bold uppercase tracking-wider text-[#667085]">
            <span className="size-1.5 rounded-full bg-[#dc2626]" /> Operação ativa
          </div>
        </div>
      )}
    </div>
  );
}