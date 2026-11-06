'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Phone, Save, Trash2, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/lib/authContext';
import { Role } from '@/lib/role';

const brazilianStates = [
  { uf: 'AC', name: 'Acre' },
  { uf: 'AL', name: 'Alagoas' },
  { uf: 'AP', name: 'Amapá' },
  { uf: 'AM', name: 'Amazonas' },
  { uf: 'BA', name: 'Bahia' },
  { uf: 'CE', name: 'Ceará' },
  { uf: 'DF', name: 'Distrito Federal' },
  { uf: 'ES', name: 'Espírito Santo' },
  { uf: 'GO', name: 'Goiás' },
  { uf: 'MA', name: 'Maranhão' },
  { uf: 'MT', name: 'Mato Grosso' },
  { uf: 'MS', name: 'Mato Grosso do Sul' },
  { uf: 'MG', name: 'Minas Gerais' },
  { uf: 'PA', name: 'Pará' },
  { uf: 'PB', name: 'Paraíba' },
  { uf: 'PR', name: 'Paraná' },
  { uf: 'PE', name: 'Pernambuco' },
  { uf: 'PI', name: 'Piauí' },
  { uf: 'RJ', name: 'Rio de Janeiro' },
  { uf: 'RN', name: 'Rio Grande do Norte' },
  { uf: 'RS', name: 'Rio Grande do Sul' },
  { uf: 'RO', name: 'Rondônia' },
  { uf: 'RR', name: 'Roraima' },
  { uf: 'SC', name: 'Santa Catarina' },
  { uf: 'SP', name: 'São Paulo' },
  { uf: 'SE', name: 'Sergipe' },
  { uf: 'TO', name: 'Tocantins' },
];

interface ViaCepResponse {
  cep?: string;
  logradouro?: string;
  complemento?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean;
}

interface CitiesData {
  state: string;
  cities: string[];
  error: string | null;
}

function maskPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 6) return `(${digits.slice(0, 2)})${digits.slice(2)}`;
  return `(${digits.slice(0, 2)})${digits.slice(2, digits.length - 4)}-${digits.slice(-4)}`;
}

function maskZipCode(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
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
      state: addressValue('state').toUpperCase(),
      zipCode: maskZipCode(addressValue('zipCode')),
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
  const [citiesData, setCitiesData] = useState<CitiesData>({ state: '', cities: [], error: null });
  const [isLookingUpCep, setIsLookingUpCep] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);
  const cepLookupController = useRef<AbortController | null>(null);
  const activeMerchant = merchants.find(merchant => merchant.idSeller === user?.tenantId);
  const isDirty = JSON.stringify(form) !== JSON.stringify(savedForm);
  const cities = citiesData.state === form.address.state ? citiesData.cities : [];
  const citiesError = citiesData.state === form.address.state ? citiesData.error : null;
  const isLoadingCities = Boolean(form.address.state && citiesData.state !== form.address.state);

  useEffect(() => {
    const state = form.address.state;
    if (!state) return;

    const controller = new AbortController();
    let cancelled = false;

    const loadCities = async () => {
      try {
        const response = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${encodeURIComponent(state)}/municipios`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Não foi possível carregar as cidades deste estado.');

        const payload: unknown = await response.json();
        if (!Array.isArray(payload)) throw new Error('A lista de cidades recebida é inválida.');
        const cityNames = payload
          .map((municipality: unknown) => {
            if (typeof municipality !== 'object' || municipality === null) return null;
            const name = (municipality as { nome?: unknown }).nome;
            return typeof name === 'string' ? name : null;
          })
          .filter((name): name is string => name !== null);
        if (!cancelled) setCitiesData({ state, cities: cityNames, error: null });
      } catch (cause) {
        if (!cancelled && !(cause instanceof DOMException && cause.name === 'AbortError')) {
          setCitiesData({
            state,
            cities: [],
            error: cause instanceof Error ? cause.message : 'Erro ao carregar as cidades deste estado.',
          });
        }
      }
    };

    void loadCities();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [form.address.state]);

  useEffect(() => () => cepLookupController.current?.abort(), []);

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
    setForm(current => ({
      ...current,
      address: {
        ...current.address,
        [field]: value,
        ...(field === 'state' ? { city: '' } : {}),
      },
    }));
    setMessage(null);
  };

  const lookupCep = (value: string) => {
    const zipCode = maskZipCode(value);
    const digits = zipCode.replace(/\D/g, '');
    updateAddress('zipCode', zipCode);
    setCepError(null);
    cepLookupController.current?.abort();
    cepLookupController.current = null;

    if (digits.length !== 8) {
      setIsLookingUpCep(false);
      return;
    }

    const controller = new AbortController();
    cepLookupController.current = controller;
    setIsLookingUpCep(true);

    void (async () => {
      try {
        const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, { signal: controller.signal });
        if (!response.ok) throw new Error('Não foi possível consultar o CEP. Tente novamente.');
        const result: ViaCepResponse = await response.json();
        if (result.erro) throw new Error('CEP não encontrado. Confira o número e tente novamente.');

        setForm(current => {
          if (current.address.zipCode.replace(/\D/g, '') !== digits) return current;
          return {
            ...current,
            address: {
              ...current.address,
              zipCode: maskZipCode(result.cep || zipCode),
              street: result.logradouro || current.address.street,
              complement: result.complemento || current.address.complement,
              neighborhood: result.bairro || current.address.neighborhood,
              city: result.localidade || current.address.city,
              state: result.uf || current.address.state,
            },
          };
        });
      } catch (cause) {
        if (cepLookupController.current === controller && !(cause instanceof DOMException && cause.name === 'AbortError')) {
          setCepError(cause instanceof Error ? cause.message : 'Erro ao consultar o CEP.');
        }
      } finally {
        if (cepLookupController.current === controller) {
          cepLookupController.current = null;
          setIsLookingUpCep(false);
        }
      }
    })();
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
                <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                  <Label htmlFor="store-zip">CEP</Label>
                  <Input
                    id="store-zip"
                    className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20"
                    value={form.address.zipCode}
                    onChange={event => lookupCep(event.target.value)}
                    autoComplete="postal-code"
                    inputMode="numeric"
                    placeholder="00000-000"
                  />
                  {isLookingUpCep && <p role="status" className="text-xs text-muted-foreground">Consultando CEP...</p>}
                  {cepError && <p role="alert" className="text-xs text-destructive">{cepError}</p>}
                </div>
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
                  <Select value={form.address.city} onValueChange={value => updateAddress('city', value)} disabled={!form.address.state || isLoadingCities}>
                    <SelectTrigger id="store-city" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20">
                      <SelectValue placeholder={isLoadingCities ? 'Carregando cidades...' : 'Selecione a cidade'} />
                    </SelectTrigger>
                    <SelectContent>
                      {form.address.city && !cities.includes(form.address.city) && (
                        <SelectItem value={form.address.city}>{form.address.city}</SelectItem>
                      )}
                      {cities.map(city => <SelectItem key={city} value={city}>{city}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {citiesError && <p role="alert" className="text-xs text-destructive">{citiesError}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store-state">Estado</Label>
                  <Select value={form.address.state} onValueChange={value => updateAddress('state', value)}>
                    <SelectTrigger id="store-state" className="h-11 rounded-lg border-0 bg-muted/70 text-sm focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-primary/20">
                      <SelectValue placeholder="Selecione o estado" />
                    </SelectTrigger>
                    <SelectContent>
                      {form.address.state && !brazilianStates.some(state => state.uf === form.address.state) && (
                        <SelectItem value={form.address.state}>{form.address.state}</SelectItem>
                      )}
                      {brazilianStates.map(state => <SelectItem key={state.uf} value={state.uf}>{state.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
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