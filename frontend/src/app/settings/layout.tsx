'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Brush, Globe, Search, SlidersHorizontal, Store, TextQuote } from 'lucide-react';

const settingTabs = [
  { href: '/settings/loja', label: 'Dados da loja', icon: Store },
  { href: '/settings/vitrine', label: 'Conteúdo da vitrine', icon: TextQuote },
  { href: '/settings/branding', label: 'Branding', icon: Brush },
  { href: '/settings/domain', label: 'Domínio', icon: Globe },
  { href: '/settings/seo', label: 'SEO', icon: Search },
];

export default function SettingsLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="settings-shell min-h-screen bg-background text-foreground">
      <header className="mb-6 border-b border-border bg-card px-4 pb-0 pt-8 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col items-center text-center">
            <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <SlidersHorizontal className="size-3.5" /> Painel de personalização da revenda
            </span>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Configurações da loja</h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">Edite as informações cadastrais e a apresentação pública da revenda ativa.</p>
          </div>
          <nav className="mx-auto mt-6 flex w-fit max-w-full gap-1.5 overflow-x-auto rounded-xl bg-muted p-1.5" role="tablist" aria-label="Seções de configurações">
            {settingTabs.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || (href !== '/settings/loja' && pathname.startsWith(`${href}/`));
              return (
                <Link
                  key={href}
                  href={href}
                  role="tab"
                  aria-selected={active}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition sm:px-4 sm:text-sm ${active ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:bg-background hover:text-foreground'}`}
                >
                  <Icon className="size-4" /> <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">{children}</div>
    </div>
  );
}