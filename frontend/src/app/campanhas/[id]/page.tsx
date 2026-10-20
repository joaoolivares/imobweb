'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { formatPrice } from '@/lib/utils';
import { useAuth } from '@/lib/authContext';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BadgePercent,
  CalendarDays,
  CarFront,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  ExternalLink,
  LoaderCircle,
  Pencil,
  Plus,
  QrCode,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';

type CampaignStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

interface Campaign {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  startAt: string | Date;
  endAt: string | Date;
  status: CampaignStatus;
  coverImage: string | null;
  createdAt: Date;
  updatedAt: Date;
  vehicles: {
    id: string;
    publicSlug: string;
    brand: string;
    model: string;
    version: string | null;
    year: number;
    mileage: number;
    price: number;
  }[];
}

interface VehicleOption {
  id: string;
  publicSlug: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  mileage: number;
  price: number;
  status: string;
  mediaUrls?: string[];
}

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function getCampaignState(campaign: Campaign, now = Date.now()) {
  if (campaign.status === 'DRAFT') return 'Rascunho';
  if (campaign.status === 'ARCHIVED' || new Date(campaign.endAt).getTime() < now) return 'Encerrada';
  if (new Date(campaign.startAt).getTime() > now) return 'Agendada';
  return 'Em andamento';
}

function getCampaignStatusStyle(campaign: Campaign) {
  const state = getCampaignState(campaign);
  if (state === 'Em andamento') return 'bg-emerald-100 text-emerald-800';
  if (state === 'Agendada') return 'bg-blue-100 text-blue-800';
  if (state === 'Rascunho') return 'bg-amber-100 text-amber-900';
  return 'bg-[#eceef0] text-[#667085]';
}

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [availableVehicles, setAvailableVehicles] = useState<VehicleOption[]>([]);
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [vehicleDrawerOpen, setVehicleDrawerOpen] = useState(false);
  const [vehiclesLoading, setVehiclesLoading] = useState(false);
  const [busyVehicleId, setBusyVehicleId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!id || !user) return;
    let cancelled = false;

    const fetchCampaign = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns/${id}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || 'Failed to fetch campaign');
        }

        const data = await response.json() as Campaign;
        if (!cancelled) {
          setCampaign(data);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchCampaign();
    return () => { cancelled = true; };
  }, [authFetch, id, user]);

  const handleEdit = () => router.push(`/campanhas/${id}/edit`);

  const handleDelete = async () => {
    if (!window.confirm('Tem certeza que deseja excluir esta campanha? Esta ação não pode ser desfeita.')) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      const response = await authFetch(`${API_URL}/campaigns/${id}`, { method: 'DELETE' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Não foi possível excluir a campanha.');
      router.push('/campanhas');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir a campanha.');
    } finally {
      setDeleting(false);
    }
  };

  const handleViewQRCode = () => {
    window.open(`/qrcode/campaign/${id}`, '_blank');
  };

  const handleViewPublicPage = () => {
    if (!campaign) return;
    window.open(`/public/campanhas/${campaign.slug}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopyPublicLink = async () => {
    if (!campaign) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/public/campanhas/${campaign.slug}`);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setError('Não foi possível copiar o link público da campanha.');
    }
  };

  const openVehicleDrawer = async () => {
    setVehicleDrawerOpen(true);
    setVehiclesLoading(true);
    setError(null);
    try {
      const response = await authFetch(`${API_URL}/vehicles?page=1&limit=100`);
      if (!response.ok) throw new Error('Não foi possível carregar o estoque de veículos.');
      const result = await response.json() as { data: VehicleOption[] };
      const campaignVehicleIds = new Set(campaign?.vehicles.map(vehicle => vehicle.id) ?? []);
      setAvailableVehicles(result.data.filter(vehicle =>
        ['AVAILABLE', 'PREPARING', 'RESERVED'].includes(vehicle.status) && !campaignVehicleIds.has(vehicle.id)
      ));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar veículos.');
    } finally {
      setVehiclesLoading(false);
    }
  };

  const handleAddVehicle = async (vehicle: VehicleOption) => {
    setBusyVehicleId(vehicle.id);
    setError(null);
    try {
      const response = await authFetch(`${API_URL}/campaigns/${id}/vehicles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vehicleId: vehicle.id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Não foi possível vincular o veículo.');
      setCampaign(current => current ? {
        ...current,
        vehicles: [...current.vehicles, {
          id: vehicle.id,
          publicSlug: vehicle.publicSlug,
          brand: vehicle.brand,
          model: vehicle.model,
          version: vehicle.version,
          year: vehicle.year,
          mileage: vehicle.mileage,
          price: vehicle.price,
        }],
      } : current);
      setAvailableVehicles(current => current.filter(item => item.id !== vehicle.id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao vincular veículo.');
    } finally {
      setBusyVehicleId(null);
    }
  };

  const handleRemoveVehicle = async (vehicleId: string) => {
    setBusyVehicleId(vehicleId);
    setError(null);
    try {
      const response = await authFetch(`${API_URL}/campaigns/${id}/vehicles/${vehicleId}`, { method: 'DELETE' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Não foi possível remover o veículo da campanha.');
      setCampaign(current => current ? {
        ...current,
        vehicles: current.vehicles.filter(vehicle => vehicle.id !== vehicleId),
      } : current);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao remover veículo.');
    } finally {
      setBusyVehicleId(null);
    }
  };

  if (loading) {
    return <div className="grid min-h-64 place-items-center text-sm text-[#667085]">Carregando detalhes da campanha...</div>;
  }

  if (!campaign) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-[#e0e3e5] bg-white p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto size-8 text-[#b70011]" />
        <h1 className="mt-3 text-lg font-bold text-[#191c1e]">Campanha não encontrada</h1>
        <p className="mt-1 text-sm text-[#667085]">{error ?? 'A campanha pode ter sido removida ou não pertence à revenda ativa.'}</p>
        <button type="button" onClick={() => router.push('/campanhas')} className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[#b70011] px-4 text-xs font-bold text-white hover:bg-[#93000b]">
          <ArrowLeft className="size-4" /> Voltar para campanhas
        </button>
      </div>
    );
  }

  const campaignState = getCampaignState(campaign);
  const statusStyle = getCampaignStatusStyle(campaign);
  const durationDays = Math.max(1, Math.ceil((new Date(campaign.endAt).getTime() - new Date(campaign.startAt).getTime()) / 86_400_000) + 1);
  const stockValue = campaign.vehicles.reduce((total, vehicle) => total + vehicle.price, 0);
  const canManage = user && ['OWNER', 'ADMIN', 'MANAGER'].includes(user.role);
  const filteredAvailableVehicles = availableVehicles.filter(vehicle =>
    `${vehicle.brand} ${vehicle.model} ${vehicle.version ?? ''} ${vehicle.year}`.toLocaleLowerCase('pt-BR').includes(vehicleSearch.trim().toLocaleLowerCase('pt-BR'))
  );

  const metrics = [
    { label: 'Veículos participantes', value: campaign.vehicles.length, detail: 'Vinculados à campanha', icon: CarFront, tone: 'text-[#b70011]', iconTone: 'bg-[#fff0ef]' },
    { label: 'Valor do estoque', value: formatPrice(stockValue), detail: 'Soma dos preços anunciados', icon: BadgePercent, tone: 'text-[#51596f]', iconTone: 'bg-[#eef1f7]' },
    { label: 'Período programado', value: `${durationDays} dias`, detail: `${formatDate(campaign.startAt)} a ${formatDate(campaign.endAt)}`, icon: CalendarDays, tone: 'text-amber-700', iconTone: 'bg-amber-50' },
    { label: 'Última atualização', value: formatDate(campaign.updatedAt), detail: 'Dados da campanha', icon: Clock3, tone: 'text-emerald-700', iconTone: 'bg-emerald-50' },
  ];

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#667085]">
          <button type="button" onClick={() => router.push('/campanhas')} className="transition hover:text-[#b70011]">Canais</button>
          <ChevronRight className="size-3" />
          <button type="button" onClick={() => router.push('/campanhas')} className="transition hover:text-[#b70011]">Campanhas</button>
          <ChevronRight className="size-3" />
          <span className="text-[#b70011]">Detalhes da campanha</span>
        </nav>
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-bold ${campaignState === 'Em andamento' ? 'bg-emerald-50 text-emerald-800' : 'bg-[#f2f4f6] text-[#59637b]'}`}>
          <span className={`size-1.5 rounded-full ${campaignState === 'Em andamento' ? 'animate-pulse bg-emerald-500' : 'bg-current'}`} />
          {campaignState === 'Em andamento' ? 'Campanha ativa no showroom digital' : campaignState}
        </span>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span className="flex min-w-0 items-center gap-2"><AlertCircle className="size-4 shrink-0" />{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Fechar aviso" className="grid size-7 shrink-0 place-items-center rounded-md hover:bg-red-100"><X className="size-4" /></button>
        </div>
      )}

      <section className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold tracking-tight text-[#191c1e] sm:text-3xl">{campaign.name}</h1>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyle}`}>
                <CheckCircle2 className="size-3.5" /> {campaignState}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#667085]">
              <div className="flex items-center gap-1.5 rounded-lg bg-[#f2f4f6] px-2.5 py-1.5">
                <span className="font-mono text-[11px] text-[#343a46]">/public/campanhas/{campaign.slug}</span>
                <button type="button" onClick={() => void handleCopyPublicLink()} title="Copiar link público" aria-label="Copiar link público" className="grid size-5 place-items-center rounded text-[#667085] transition hover:text-[#b70011]">
                  {copiedLink ? <Check className="size-3.5 text-emerald-700" /> : <Copy className="size-3.5" />}
                </button>
              </div>
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5 text-[#51596f]" />{formatDate(campaign.startAt)} a {formatDate(campaign.endAt)}</span>
              <span className="rounded-full bg-[#fff0ef] px-2 py-1 text-[10px] font-bold text-[#b70011]">{durationDays} dias de veiculação</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleViewPublicPage} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#eceef0] px-3.5 text-xs font-semibold text-[#343a46] transition hover:bg-[#e0e3e5]">
              <ExternalLink className="size-4" /> Ver página pública
            </button>
            <button type="button" onClick={handleViewQRCode} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#eceef0] px-3.5 text-xs font-semibold text-[#343a46] transition hover:bg-[#e0e3e5]">
              <QrCode className="size-4" /> QR Code
            </button>
            {canManage && <button type="button" onClick={handleEdit} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#b70011] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#93000b]">
              <Pencil className="size-4" /> Editar campanha
            </button>}
            {canManage && <button type="button" onClick={() => void handleDelete()} disabled={deleting} title="Excluir campanha" aria-label="Excluir campanha" className="grid size-10 place-items-center rounded-lg text-[#ba1a1a] transition hover:bg-[#fff0ef] disabled:opacity-50">
              {deleting ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            </button>}
          </div>
        </div>
      </section>

      <section aria-label="Indicadores da campanha" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, detail, icon: Icon, tone, iconTone }) => (
          <article key={label} className="flex min-h-28 flex-col justify-between rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">{label}</span>
              <span className={`grid size-8 place-items-center rounded-lg ${iconTone} ${tone}`}><Icon className="size-4" /></span>
            </div>
            <div className="mt-2 min-w-0">
              <p className="truncate [font-family:'Space_Grotesk',sans-serif] text-xl font-bold tabular-nums text-[#191c1e]">{value}</p>
              <p className="mt-0.5 truncate text-[10px] text-[#667085]">{detail}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-5 xl:col-span-8">
          <section className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#eef0f2] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-[#fff0ef] text-[#b70011]"><ArrowUpRight className="size-4" /></span>
                <h2 className="[font-family:'Space_Grotesk',sans-serif] text-base font-bold text-[#191c1e]">Visão geral da campanha</h2>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">ID: #{campaign.id.slice(0, 8).toUpperCase()}</span>
            </div>

            <div>
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#667085]">Descrição</span>
              <div className="rounded-lg bg-[#f2f4f6] p-4 text-sm leading-6 text-[#343a46]">
                {campaign.description || <span className="italic text-[#98a2b3]">Nenhuma descrição cadastrada para esta campanha.</span>}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-lg bg-[#f7f9fb] p-3.5">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#667085]">Status operacional</span>
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#343a46]"><span className={`size-2 rounded-full ${campaignState === 'Em andamento' ? 'bg-emerald-500' : campaignState === 'Agendada' ? 'bg-blue-500' : campaignState === 'Rascunho' ? 'bg-amber-500' : 'bg-[#98a2b3]'}`} />{campaignState}</span>
              </div>
              <div className="rounded-lg bg-[#f7f9fb] p-3.5">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#667085]">Endereço público</span>
                <button type="button" onClick={() => void handleCopyPublicLink()} className="inline-flex max-w-full items-center gap-1 text-left font-mono text-xs font-bold text-[#b70011] hover:underline"><span className="truncate">/campanhas/{campaign.slug}</span>{copiedLink ? <Check className="size-3.5 shrink-0" /> : <Copy className="size-3.5 shrink-0" />}</button>
              </div>
              <div className="rounded-lg bg-[#f7f9fb] p-3.5">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#667085]">Criada em</span>
                <span className="text-xs font-semibold text-[#343a46]">{new Date(campaign.createdAt).toLocaleString('pt-BR')}</span>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
            <div className="flex flex-col gap-3 border-b border-[#eef0f2] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2.5">
                  <CarFront className="size-5 text-[#b70011]" />
                  <h2 className="[font-family:'Space_Grotesk',sans-serif] text-base font-bold text-[#191c1e]">Veículos participantes</h2>
                  <span className="rounded-full bg-[#f2f4f6] px-2 py-0.5 text-[10px] font-bold text-[#59637b]">{campaign.vehicles.length}</span>
                </div>
                <p className="mt-1 text-xs text-[#667085]">Estoque exibido na página pública da campanha.</p>
              </div>
              {canManage && <button type="button" onClick={() => void openVehicleDrawer()} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#b70011] px-3.5 text-xs font-bold text-white transition hover:bg-[#93000b]">
                <Plus className="size-4" /> Vincular veículos
              </button>}
            </div>

            {campaign.vehicles.length ? (
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {campaign.vehicles.map(vehicle => (
                  <article key={vehicle.id} className="flex min-w-0 items-center gap-3 rounded-lg border border-[#e6e8ea] bg-[#f7f9fb] p-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#e6e8ea] text-[#51596f]"><CarFront className="size-5" /></span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-xs font-bold text-[#191c1e]">{vehicle.brand} {vehicle.model} {vehicle.version ?? ''}</h3>
                      <p className="mt-0.5 text-[10px] text-[#667085]">{vehicle.year} · {Number(vehicle.mileage).toLocaleString('pt-BR')} km</p>
                      <p className="mt-1 text-xs font-bold tabular-nums text-[#b70011]">{formatPrice(vehicle.price)}</p>
                    </div>
                    {canManage && <button type="button" disabled={busyVehicleId === vehicle.id} onClick={() => void handleRemoveVehicle(vehicle.id)} aria-label={`Remover ${vehicle.brand} ${vehicle.model}`} title="Remover da campanha" className="grid size-8 shrink-0 place-items-center rounded-md text-[#667085] transition hover:bg-[#ffdad6] hover:text-[#93000a] disabled:opacity-50">
                      {busyVehicleId === vehicle.id ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                    </button>}
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-4 flex min-h-48 flex-col items-center justify-center rounded-lg bg-[#f2f4f6] px-5 py-8 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-[#e0e3e5] text-[#51596f]"><CarFront className="size-6" /></span>
                <h3 className="mt-3 text-sm font-bold text-[#191c1e]">Nenhum veículo vinculado ainda</h3>
                <p className="mt-1 max-w-md text-xs leading-5 text-[#667085]">Selecione veículos do estoque para exibi-los na página pública e compor esta campanha.</p>
                {canManage && <button type="button" onClick={() => void openVehicleDrawer()} className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#b70011] px-4 text-xs font-bold text-white transition hover:bg-[#93000b]"><Plus className="size-4" /> Buscar no estoque</button>}
              </div>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-5 xl:col-span-4">
          <section className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center gap-2.5 border-b border-[#eef0f2] pb-3">
              <CalendarDays className="size-5 text-[#b70011]" />
              <h2 className="[font-family:'Space_Grotesk',sans-serif] text-base font-bold text-[#191c1e]">Período e distribuição</h2>
            </div>
            <dl className="mt-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-xs text-[#667085]">Início da veiculação</dt>
                <dd className="text-right text-xs font-semibold text-[#191c1e]">{formatDate(campaign.startAt)}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-xs text-[#667085]">Término da veiculação</dt>
                <dd className="text-right text-xs font-semibold text-[#191c1e]">{formatDate(campaign.endAt)}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-xs text-[#667085]">Situação</dt>
                <dd className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusStyle}`}>{campaignState}</dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-[#eef0f2] pt-3">
                <dt className="text-xs text-[#667085]">Veículos vinculados</dt>
                <dd className="text-right text-xs font-bold tabular-nums text-[#191c1e]">{campaign.vehicles.length}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-xs text-[#667085]">Valor anunciado</dt>
                <dd className="text-right text-xs font-bold tabular-nums text-[#b70011]">{formatPrice(stockValue)}</dd>
              </div>
            </dl>
            <div className="mt-5 rounded-lg bg-[#f2f4f6] p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#191c1e]"><Share2 className="size-4 text-[#b70011]" /> Link da campanha</div>
              <p className="mt-1.5 break-all font-mono text-[10px] leading-4 text-[#667085]">/public/campanhas/{campaign.slug}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => void handleCopyPublicLink()} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#e0e3e5] bg-white px-2 text-[10px] font-semibold text-[#343a46] transition hover:bg-[#eceef0]">{copiedLink ? <Check className="size-3.5 text-emerald-700" /> : <Copy className="size-3.5" />}{copiedLink ? 'Link copiado' : 'Copiar link'}</button>
                <button type="button" onClick={handleViewPublicPage} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#e0e3e5] bg-white px-2 text-[10px] font-semibold text-[#343a46] transition hover:bg-[#eceef0]"><ExternalLink className="size-3.5" /> Abrir página</button>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center gap-2.5">
              <Clock3 className="size-5 text-[#ba0035]" />
              <h2 className="[font-family:'Space_Grotesk',sans-serif] text-base font-bold text-[#191c1e]">Registro da campanha</h2>
            </div>
            <div className="mt-4 space-y-4">
              <div className="flex gap-3">
                <span className="mt-1 size-2 shrink-0 rounded-full bg-[#dc2626]" />
                <div><p className="text-xs font-semibold text-[#191c1e]">Campanha criada</p><p className="mt-0.5 text-[10px] text-[#667085]">{new Date(campaign.createdAt).toLocaleString('pt-BR')}</p></div>
              </div>
              <div className="flex gap-3">
                <span className="mt-1 size-2 shrink-0 rounded-full bg-[#51596f]" />
                <div><p className="text-xs font-semibold text-[#191c1e]">Última atualização</p><p className="mt-0.5 text-[10px] text-[#667085]">{new Date(campaign.updatedAt).toLocaleString('pt-BR')}</p></div>
              </div>
            </div>
          </section>
        </aside>
      </div>

      {vehicleDrawerOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="campaign-vehicles-title" className="fixed inset-0 z-[70] flex justify-end bg-[#191c1e]/40 backdrop-blur-sm" onClick={() => setVehicleDrawerOpen(false)}>
          <aside className="flex h-full w-full max-w-lg flex-col border-l border-[#e0e3e5] bg-white shadow-2xl" onClick={event => event.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-[#e0e3e5] p-5">
              <div>
                <h2 id="campaign-vehicles-title" className="[font-family:'Space_Grotesk',sans-serif] text-lg font-bold text-[#191c1e]">Vincular veículos</h2>
                <p className="mt-1 text-xs text-[#667085]">Selecione unidades ativas do estoque para esta campanha.</p>
              </div>
              <button type="button" onClick={() => setVehicleDrawerOpen(false)} aria-label="Fechar" className="grid size-8 place-items-center rounded-lg text-[#667085] transition hover:bg-[#f2f4f6]"><X className="size-4" /></button>
            </div>
            <div className="border-b border-[#e6e8ea] p-4">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#667085]" />
                <input value={vehicleSearch} onChange={event => setVehicleSearch(event.target.value)} placeholder="Buscar por marca, modelo ou ano" aria-label="Buscar veículos do estoque" className="h-10 w-full rounded-lg border border-[#e0e3e5] bg-[#f7f9fb] pl-9 pr-3 text-xs outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/10" />
              </label>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {vehiclesLoading ? (
                <div className="flex h-40 items-center justify-center gap-2 text-xs text-[#667085]"><LoaderCircle className="size-4 animate-spin text-[#b70011]" /> Carregando estoque...</div>
              ) : filteredAvailableVehicles.length ? (
                <div className="space-y-2">
                  {filteredAvailableVehicles.map(vehicle => (
                    <article key={vehicle.id} className="flex items-center gap-3 rounded-lg border border-[#e0e3e5] p-3 transition hover:bg-[#f7f9fb]">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#f2f4f6] text-[#51596f]"><CarFront className="size-5" /></span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-xs font-bold text-[#191c1e]">{vehicle.brand} {vehicle.model} {vehicle.version ?? ''}</h3>
                        <p className="mt-0.5 text-[10px] text-[#667085]">{vehicle.year} · {Number(vehicle.mileage).toLocaleString('pt-BR')} km</p>
                        <p className="mt-1 text-xs font-bold tabular-nums text-[#b70011]">{formatPrice(vehicle.price)}</p>
                      </div>
                      <button type="button" disabled={busyVehicleId === vehicle.id} onClick={() => void handleAddVehicle(vehicle)} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-[#fff0ef] px-2.5 text-[10px] font-bold text-[#b70011] transition hover:bg-[#ffdad6] disabled:opacity-50">
                        {busyVehicleId === vehicle.id ? <LoaderCircle className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />} Incluir
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="flex h-40 flex-col items-center justify-center text-center">
                  <CarFront className="size-7 text-[#98a2b3]" />
                  <p className="mt-2 text-xs font-semibold text-[#343a46]">Nenhum veículo disponível</p>
                  <p className="mt-1 text-[10px] text-[#667085]">Ajuste a busca ou confira o estoque ativo.</p>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-[#e0e3e5] bg-[#f7f9fb] p-4">
              <span className="text-[11px] text-[#667085]">{campaign.vehicles.length} veículos vinculados</span>
              <button type="button" onClick={() => setVehicleDrawerOpen(false)} className="h-9 rounded-lg bg-[#191c1e] px-4 text-xs font-semibold text-white transition hover:bg-[#343a46]">Concluir</button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}