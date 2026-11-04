'use client';

import { useEffect, useState } from 'react';
import { CarFront, ContactRound, ExternalLink, Home, RotateCcw, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/authContext';

interface StorefrontCopy {
  heroTitle: string;
  heroDescription: string;
  inventoryTitle: string;
  inventoryDescription: string;
  aboutTitle: string;
  aboutDescription: string;
  contactTitle: string;
  contactDescription: string;
  vehicleContactNote: string;
  financeTitle: string;
  financeDisclaimer: string;
}

const emptyCopy: StorefrontCopy = {
  heroTitle: '',
  heroDescription: '',
  inventoryTitle: '',
  inventoryDescription: '',
  aboutTitle: '',
  aboutDescription: '',
  contactTitle: '',
  contactDescription: '',
  vehicleContactNote: '',
  financeTitle: '',
  financeDisclaimer: '',
};

function normalizeCopy(value: unknown): StorefrontCopy {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...emptyCopy };
  const record = value as Record<string, unknown>;
  const copy = { ...emptyCopy };
  for (const key of Object.keys(emptyCopy) as Array<keyof StorefrontCopy>) {
    if (typeof record[key] === 'string') copy[key] = record[key];
  }
  return copy;
}

export default function SettingsStorefrontCopyPage() {
  const { fetch: authFetch, user } = useAuth();
  const [tenantSlug, setTenantSlug] = useState('');
  const [copy, setCopy] = useState<StorefrontCopy>({ ...emptyCopy });
  const [savedCopy, setSavedCopy] = useState<StorefrontCopy>({ ...emptyCopy });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const isDirty = JSON.stringify(copy) !== JSON.stringify(savedCopy);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const load = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/tenant/settings`);
        if (!response.ok) throw new Error('Não foi possível carregar o conteúdo da vitrine.');
        const settings = await response.json() as { tenantSlug?: string; storefrontContent?: unknown };
        const loaded = normalizeCopy(settings.storefrontContent);
        if (!cancelled) {
          setTenantSlug(settings.tenantSlug ?? '');
          setCopy(loaded);
          setSavedCopy(loaded);
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erro ao carregar o conteúdo da vitrine.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [authFetch, user]);

  const update = (field: keyof StorefrontCopy, value: string) => {
    setCopy(current => ({ ...current, [field]: value }));
    setMessage(null);
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/tenant/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storefrontContent: copy }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        const detail = Array.isArray(payload?.message) ? payload.message.join('; ') : payload?.message;
        throw new Error(detail || 'Não foi possível salvar o conteúdo da vitrine.');
      }
      const settings = await response.json() as { tenantSlug?: string; storefrontContent?: unknown };
      const saved = normalizeCopy(settings.storefrontContent);
      if (settings.tenantSlug) setTenantSlug(settings.tenantSlug);
      setCopy(saved);
      setSavedCopy(saved);
      setMessage('Conteúdo salvo para a revenda ativa. As alterações aparecem na vitrine ao recarregá-la.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erro ao salvar o conteúdo da vitrine.');
    } finally {
      setIsSaving(false);
    }
  };

  const field = (key: keyof StorefrontCopy, label: string, maxLength: number, rows = 2) => (
    <div className="space-y-2" key={key}>
      <Label htmlFor={`copy-${key}`}>{label}</Label>
      <RichTextEditor
        id={`copy-${key}`}
        value={copy[key]}
        onChange={html => update(key, html)}
        maxLength={maxLength * 8}
        compact={rows <= 2}
        placeholder="Deixe em branco para usar o texto padrão da vitrine"
      />
    </div>
  );
  const storefrontBaseUrl = process.env.NEXT_PUBLIC_STOREFRONT_URL
    || (process.env.NODE_ENV !== 'production' ? 'http://localhost:3003' : null);
  const previewUrl = tenantSlug && storefrontBaseUrl
    ? `${storefrontBaseUrl.replace(/\/$/, '')}/preview/${encodeURIComponent(tenantSlug)}`
    : null;

  return (
    <div className="space-y-6 py-2">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="flex flex-col gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold uppercase tracking-wider text-primary">Configurações gerais</span>
              <span aria-hidden="true">·</span>
              <span>{tenantSlug || 'Revenda ativa'}</span>
            </div>
            <h2 className="mt-2 text-xl font-semibold tracking-tight">Conteúdo da vitrine</h2>
            <p className="mt-1 text-sm text-muted-foreground">Edite os textos públicos da revenda ativa com formatação (negrito, cores, listas, links) ou direto em HTML pelo botão &lt;/&gt;. Campos vazios mantêm o padrão do tema.</p>
          </div>
          {previewUrl && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              aria-disabled={isDirty || isSaving}
              onClick={event => { if (isDirty || isSaving) event.preventDefault(); }}
              className={`inline-flex min-h-10 items-center gap-2 self-start rounded-lg border border-border bg-card px-4 text-sm font-semibold shadow-sm transition hover:bg-muted sm:self-auto ${isDirty || isSaving ? 'pointer-events-none opacity-50' : ''}`}
              title={isDirty ? 'Salve as alterações para visualizar a vitrine atualizada' : 'Abrir a vitrine pública da revenda ativa'}
            >
              <ExternalLink className="size-4 text-primary" /> Pré-visualizar na vitrine
            </a>
          )}
        </header>

        {isLoading && <p role="status" className="text-sm text-muted-foreground">Carregando conteúdo da revenda ativa...</p>}
        {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        {message && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}

        <form onSubmit={save} className="space-y-5">
          <Card className="rounded-xl border-border/70 bg-card shadow-sm">
            <CardHeader className="border-b border-border/60 pb-4">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="font-headline-sm flex items-center gap-2"><span className="size-2 rounded-full bg-primary" />Página inicial</CardTitle>
                  <CardDescription>Texto do destaque principal e apresentação do estoque.</CardDescription>
                </div>
                <Home className="size-5 text-primary/70" />
              </div>
            </CardHeader>
            <CardContent className="grid gap-5 pt-5 md:grid-cols-2">
              {field('heroTitle', 'Título principal', 100)}
              {field('heroDescription', 'Descrição principal', 400, 3)}
              {field('inventoryTitle', 'Título do estoque', 100)}
              {field('inventoryDescription', 'Descrição do estoque', 300, 3)}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-border/70 bg-card shadow-sm">
            <CardHeader className="border-b border-border/60 pb-4">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="font-headline-sm flex items-center gap-2"><span className="size-2 rounded-full bg-secondary" />Sobre e contato</CardTitle>
                  <CardDescription>Apresentação institucional e orientação para quem quer falar com a loja.</CardDescription>
                </div>
                <ContactRound className="size-5 text-primary/70" />
              </div>
            </CardHeader>
            <CardContent className="grid gap-5 pt-5 md:grid-cols-2">
              {field('aboutTitle', 'Título “Sobre a loja”', 120)}
              {field('aboutDescription', 'Apresentação da loja', 1000, 5)}
              {field('contactTitle', 'Título do contato', 100)}
              {field('contactDescription', 'Descrição do contato', 400, 3)}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-border/70 bg-card shadow-sm">
            <CardHeader className="border-b border-border/60 pb-4">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="font-headline-sm flex items-center gap-2"><span className="size-2 rounded-full bg-primary" />Detalhe do veículo</CardTitle>
                  <CardDescription>Textos de contato e transparência do simulador.</CardDescription>
                </div>
                <CarFront className="size-5 text-primary/70" />
              </div>
            </CardHeader>
            <CardContent className="grid gap-5 pt-5 md:grid-cols-2">
              {field('vehicleContactNote', 'Nota abaixo do botão de contato', 300, 3)}
              {field('financeTitle', 'Título da simulação', 100)}
              {field('financeDisclaimer', 'Aviso da simulação', 300, 3)}
            </CardContent>
          </Card>

          <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-4 pb-8">
            <Button type="button" variant="ghost" disabled={!isDirty || isSaving} onClick={() => { setCopy(savedCopy); setMessage(null); setError(null); }} className="gap-2">
              <RotateCcw className="size-4" /> Descartar alterações
            </Button>
            <Button type="submit" disabled={!isDirty || isSaving || isLoading} className="gap-2">
              <Save className="size-4" /> {isSaving ? 'Salvando...' : 'Salvar conteúdo'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}