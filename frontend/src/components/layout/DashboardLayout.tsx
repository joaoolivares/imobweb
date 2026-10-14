'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bell, Menu, Search } from 'lucide-react';
import { Sidebar } from './sidebar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/authContext';

export default function DashboardLayout({
  children,
  renderShell = false,
}: {
  children: React.ReactNode;
  renderShell?: boolean;
}) {
  const { user, merchants } = useAuth();
  const activeMerchant = merchants.find(merchant => merchant.idSeller === user?.tenantId);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  if (!renderShell) return <>{children}</>;

  return (
    <div className="min-h-dvh bg-[#f7f9fb] text-[#191c1e]">
      <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between border-b border-[#e0e3e5] bg-white/90 px-4 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl lg:left-64 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
            className="lg:hidden"
          >
            <Menu className="size-5" />
          </Button>
          <span className="truncate text-sm font-semibold text-[#343a46]">{activeMerchant?.name ?? 'Concessionária'}</span>
        </div>
        <div className="flex items-center gap-3 sm:gap-5">
          <nav className="hidden items-center gap-5 sm:flex">
            <Link href="/veiculos" className="text-xs font-semibold text-[#59637b] transition hover:text-[#b70011]">Catálogo ativo</Link>
            <Link href="/marketplaces" className="text-xs font-semibold text-[#59637b] transition hover:text-[#b70011]">Negociações</Link>
          </nav>
          <Link href="/campanhas" aria-label="Notificações e campanhas" className="grid size-9 place-items-center rounded-lg text-[#59637b] transition hover:bg-[#f1f3f5] hover:text-[#191c1e]">
            <Bell className="size-[18px]" />
          </Link>
          <Link href="/veiculos" aria-label="Buscar veículos" className="grid size-9 place-items-center rounded-lg text-[#59637b] transition hover:bg-[#f1f3f5] hover:text-[#191c1e]">
            <Search className="size-[18px]" />
          </Link>
          <span aria-label={user?.name ?? 'Usuário'} className="grid size-9 place-items-center rounded-full bg-[#b70011] text-sm font-bold text-white">
            {user?.name?.charAt(0).toUpperCase() ?? 'U'}
          </span>
        </div>
      </header>

      <div className="min-h-dvh">
        <aside className={`fixed bottom-0 left-0 top-16 z-50 w-64 border-r border-[#e0e3e5] bg-[#f0f2f5] transition-transform duration-200 lg:top-0 lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <Sidebar onNavigate={() => setIsSidebarOpen(false)} />
        </aside>
        <main className="min-h-dvh min-w-0 overflow-y-auto px-4 pb-10 pt-20 sm:px-6 lg:ml-64 lg:px-8 lg:pt-20">
          {children}
        </main>
      </div>

      {isSidebarOpen && (
        <div
          className="fixed inset-x-0 bottom-0 top-16 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-200 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
}