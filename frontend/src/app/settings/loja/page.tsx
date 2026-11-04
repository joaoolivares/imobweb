'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Phone, Save, Trash2, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/authContext';
import { Role } from '@/lib/role';

function maskPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 6) return `(${digits.slice(0, 2)})${digits.slice(2)}`;
  return `(${digits.slice(0, 2)})${digits.slice(2, digits.length - 4)}-${digits.slice(-4)}`;
}

interface StoreAddressForm {
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
}

interface StoreForm {
  displayName: string;
  description: string;
  phone: string;
  whatsapp: string;
  contactEmail: string;
  address: StoreAddressForm;
}

interface SettingsResponse {
  displayName?: string | null;
  description?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  contactEmail?: string | null;
  address?: unknown;
}

const emptyAddress: StoreAddressForm = {
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
  zipCode: '',
};

const emptyForm: StoreForm = {
  displayName: '',
  description: '',
  phone: '',
  whatsapp: '',
  contactEmail: '',
  address: emptyAddress,
};

function formFromSettings(settings: SettingsResponse): StoreForm {
  const address = settings.address && typeof settings.address === 'object' && !Array.isArray(settings.address)
    ? settings.address as Record<string, unknown>
    : {};
  const addressValue = (key: keyof StoreAddressForm) => typeof address[key] === 'string' ? address[key] as string : '';

  return {
    displayName: settings.displayName ?? '',
    description: settings.description ?? '',
    phone: maskPhone(settings.phone ?? ''),
    whatsapp: maskPhone(settings.whatsapp ?? ''),
    contactEmail: settings.contactEmail ?? '',
    address: {
      street: addressValue('street'),
      number: addressValue('number'),
      complement: addressValue('complement'),
      neighborhood: addressValue('neighborhood'),
      city: addressValue('city'),
      state: addressValue('state'),
      zipCode: addressValue('zipCode'),
    },
  };
}

function hasStoreData(form: StoreForm) {
  return Boolean(
    form.displayName.trim()
    || form.description.trim()
    || form.phone.trim()
    || form.whatsapp.trim()
    || form.contactEmail.trim()
    || Object.values(form.address).some(value => value.trim()),
  );
}

function nullableText(value: string) {
  return value.trim() || null;
}

export default function SettingsStorePage() {
  const { fetch: authFetch, logout, merchants, user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<StoreForm>(emptyForm);
  const [savedForm, setSavedForm] = useState<StoreForm>(emptyForm);
  const [hasRecord, setHasRecord] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const activeMerchant = merchants.find(merchant => merchant.idSeller === user?.tenantId);
  const isDirty = JSON.stringify(form) !== JSON.stringify(savedForm);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const load = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/tenant/settings`);
        if (!response.ok) throw new Error('Não foi possível carregar os dados da loja.');
        const settings: SettingsResponse = await response.json();
        const loaded = formFromSettings(settings);
        if (!cancelled) {
          setForm(loaded);
          setSavedForm(loaded);
          setHasRecord(hasStoreData(loaded));
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erro ao carregar os dados da loja.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => { cancelled = true; };
  }, [authFetch, user]);

  const updateField = (field: keyof Omit<StoreForm, 'address'>, value: string) => {
    setForm(current => ({ ...current, [field]: value }));
    setMessage(null);
  };

  const updateAddress = (field: keyof StoreAddressForm, value: string) => {
    setForm(current => ({ ...current, address: { ...current.address, [field]: value } }));
    setMessage(null);
  };

  const persist = async (nextForm: StoreForm, cleared = false) => {
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const address = Object.fromEntries(
        Object.entries(nextForm.address)
          .map(([key, value]) => [key, value.trim()])
          .filter(([, value]) => value),
      );
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/tenant/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: nullableText(nextForm.displayName),
          description: nullableText(nextForm.description),
          phone: nullableText(nextForm.phone),
          whatsapp: nullableText(nextForm.whatsapp),
          contactEmail: nullableText(nextForm.contactEmail),
          address,
        }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        const detail = Array.isArray(payload?.message) ? payload.message.join('; ') : payload?.message;
        throw new Error(detail || 'Não foi possível salvar os dados da loja.');
      }

      const settings: SettingsResponse = await response.json();
      const saved = formFromSettings(settings);
      setForm(saved);
      setSavedForm(saved);
      setHasRecord(hasStoreData(saved));
      setMessage(cleared ? 'Os dados opcionais da loja foram removidos.' : 'Dados da loja salvos.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erro ao salvar os dados da loja.');
    } finally {
      setIsSaving(false);
    }
  };

  const clearRecord = () => {
    if (!window.confirm('Remover nome público, descrição, contatos e endereço desta vitrine?')) return;
    const cleared: StoreForm = { ...emptyForm, address: { ...emptyAddress } };
    setForm(cleared);
    void persist(cleared, true);
  };

  const deleteMerchant = async () => {
    const merchantName = activeMerchant?.name ?? (form.displayName.trim() || 'revenda ativa');
    if (!window.confirm(
      `Excluir permanentemente a revenda "${merchantName}" e todos os seus dados e imagens? Esta ação não pode ser desfeita.`
    )) return;

    setIsDeleting(true);
    setDeleteError(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/tenant`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        const detail = Array.isArray(payload?.message) ? payload.message.join('; ') : payload?.message;
        throw new Error(detail || 'Não foi possível excluir a revenda.');
      }

      logout();
      router.replace('/login');
    } catch (cause) {
      setDeleteError(cause instanceof Error ? cause.message : 'Erro ao excluir a revenda.');
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 py-2">
      <div className="space-y-6">
        <header className="flex flex-col gap-2 border-b border-border/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-semibold tracking-tight">Dados da loja</h2>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${isDirty ? 'bg-amber-100 text-amber-800' : 'bg-muted text-muted-foreground'}`}>
                {isLoading ? 'Carregando' : isDirty ? 'Alterações pendentes' : 'Sincronizado'}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">Cadastre as informações exibidas em “Sobre a loja” e nos canais de contato da vitrine pública.</p>
          </div>
        </header>

        {isLoading && <p role="status" className="text-sm text-muted-foreground">Carregando dados da revenda ativa...</p>}
        {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        {message && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}

        <form onSubmit={event => { event.preventDefault(); void persist(form); }} className="space-y-5">
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Card className="h-full border-border/70 shadow-sm">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2"><span className="size-2 rounded-full bg-primary" />Identidade e apresentação</CardTitle>
                    <CardDescription>Nome público e texto de apresentação da revenda.</CardDescription>
                  </div>
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><UserRound className="size-4" /></span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="store-display-name">Nome da loja</Label>
                  <Input id="store-display-name" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" value={form.displayName} onChange={event => updateField('displayName', event.target.value)} maxLength={120} placeholder="Ex.: Revenda Central" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store-description">Sobre a loja</Label>
                  <Textarea id="store-description" className="min-h-32 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" value={form.description} onChange={event => updateField('description', event.target.value)} rows={5} maxLength={1000} placeholder="Conte sobre a loja e o atendimento oferecido." />
                  <p className="text-right text-xs text-muted-foreground">{form.description.length}/1000</p>
                </div>
              </CardContent>
            </Card>

            <Card className="h-full border-border/70 shadow-sm">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2"><span className="size-2 rounded-full bg-secondary" />Atendimento</CardTitle>
                    <CardDescription>Contatos usados nos botões de telefone e WhatsApp da vitrine.</CardDescription>
                  </div>
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Phone className="size-4" /></span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="store-phone">Telefone</Label>
                  <Input id="store-phone" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" type="tel" value={form.phone} onChange={event => updateField('phone', maskPhone(event.target.value))} placeholder="(11)3333-4444" inputMode="tel" maxLength={14} autoComplete="tel" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store-whatsapp">WhatsApp</Label>
                  <Input id="store-whatsapp" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" type="tel" value={form.whatsapp} onChange={event => updateField('whatsapp', maskPhone(event.target.value))} placeholder="(11)99999-9999" inputMode="tel" maxLength={14} autoComplete="tel" />
                  <p className="text-xs text-muted-foreground">Informe o DDD. O link de conversa é gerado automaticamente.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store-contact-email">E-mail para receber contatos</Label>
                  <Input id="store-contact-email" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" type="email" value={form.contactEmail} onChange={event => updateField('contactEmail', event.target.value)} placeholder="contato@sualoja.com.br" autoComplete="email" maxLength={254} />
                  <p className="text-xs text-muted-foreground">Mensagens enviadas pela vitrine serão encaminhadas para este endereço.</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-sm lg:col-span-2">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2"><span className="size-2 rounded-full bg-primary" />Endereço</CardTitle>
                    <CardDescription>O endereço cadastrado será mostrado na área de contato da loja.</CardDescription>
                  </div>
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><MapPin className="size-4" /></span>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                  <Label htmlFor="store-street">Logradouro</Label>
                  <Input id="store-street" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" value={form.address.street} onChange={event => updateAddress('street', event.target.value)} autoComplete="address-line1" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store-number">Número</Label>
                  <Input id="store-number" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" value={form.address.number} onChange={event => updateAddress('number', event.target.value)} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="store-complement">Complemento</Label>
                  <Input id="store-complement" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" value={form.address.complement} onChange={event => updateAddress('complement', event.target.value)} autoComplete="address-line2" />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="store-neighborhood">Bairro</Label>
                  <Input id="store-neighborhood" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" value={form.address.neighborhood} onChange={event => updateAddress('neighborhood', event.target.value)} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="store-city">Cidade</Label>
                  <Input id="store-city" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" value={form.address.city} onChange={event => updateAddress('city', event.target.value)} autoComplete="address-level2" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store-state">Estado</Label>
                  <Input id="store-state" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" value={form.address.state} onChange={event => updateAddress('state', event.target.value)} maxLength={2} autoComplete="address-level1" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store-zip">CEP</Label>
                  <Input id="store-zip" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20" value={form.address.zipCode} onChange={event => updateAddress('zipCode', event.target.value)} autoComplete="postal-code" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Button type="button" variant="danger" disabled={!hasRecord || isSaving || isLoading} onClick={clearRecord} className="gap-2">
              <Trash2 className="size-4" /> Limpar dados da loja
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" disabled={!isDirty || isSaving} onClick={() => { setForm(savedForm); setError(null); setMessage(null); }}>Descartar alterações</Button>
              <Button type="submit" disabled={!isDirty || isSaving || isLoading} className="gap-2">
                <Save className="size-4" />
                {isSaving ? 'Salvando...' : hasRecord ? 'Salvar alterações' : 'Cadastrar dados da loja'}
              </Button>
            </div>
          </div>
        </form>

        {user?.role === Role.OWNER && (
          <Card className="border-destructive/40 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <Trash2 className="size-4" /> Excluir revenda
              </CardTitle>
              <CardDescription>
                Exclui permanentemente a revenda ativa, incluindo veículos, contatos, campanhas, configurações e imagens. Contas vinculadas a outras revendas serão preservadas.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {deleteError && (
                <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  {deleteError}
                </p>
              )}
              <Button
                type="button"
                variant="danger"
                className="gap-2"
                disabled={isDeleting}
                onClick={() => void deleteMerchant()}
              >
                <Trash2 className="size-4" />
                {isDeleting ? 'Excluindo revenda...' : 'Excluir esta revenda'}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}