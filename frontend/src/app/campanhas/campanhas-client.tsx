'use client';

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowDownToLine,
  CalendarDays,
  CarFront,
  CheckCircle2,
  Clock3,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
  TrendingUp,
  UsersRound,
} from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/authContext';
import { formatPrice } from '@/lib/utils';

type CampaignStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
type CampaignFilter = 'all' | 'active' | 'draft' | 'scheduled' | 'archived';
type CampaignGroup = Exclude<CampaignFilter, 'all'>;

interface CampaignVehicle {
  id: string;
  publicSlug: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  mileage: number;
  price: number;
}

interface Campaign {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  startAt: string | Date;
  endAt: string | Date;
  status: CampaignStatus;
  coverImage: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  vehicles: CampaignVehicle[];
}

const demoPerformance = [
  { leads: 142, sales: 9, conversion: '6,3%', costPerLead: 1820 },
  { leads: 38, sales: 2, conversion: '5,2%', costPerLead: 2410 },
  { leads: 98, sales: 4, conversion: '4,1%', costPerLead: 1980 },
  { leads: 0, sales: 0, conversion: '—', costPerLead: 0 },
];

const formatDate = (value: string | Date) => new Date(value).toLocaleDateString('pt-BR');

function getCampaignGroup(campaign: Campaign, now = Date.now()): CampaignGroup {
  if (campaign.status === 'DRAFT') return 'draft';
  if (campaign.status === 'ARCHIVED' || new Date(campaign.endAt).getTime() < now) return 'archived';
  if (new Date(campaign.startAt).getTime() > now) return 'scheduled';
  return 'active';
}

const groupLabels: Record<CampaignGroup, string> = {
  active: 'Em andamento',
  draft: 'Rascunho',
  scheduled: 'Agendada',
  archived: 'Encerrada',
};

const groupStyles: Record<CampaignGroup, string> = {
  active: 'bg-emerald-50 text-emerald-800',
  draft: 'bg-amber-50 text-amber-900',
  scheduled: 'bg-blue-50 text-blue-800',
  archived: 'bg-[#eceef0] text-[#667085]',
};

export default function CampanhasClient() {
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<CampaignFilter>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'recent' | 'oldest' | 'ending'>('recent');
  const [page, setPage] = useState(1);
  const [busyCampaignId, setBusyCampaignId] = useState<string | null>(null);
  const canManage = user && ['OWNER', 'ADMIN', 'MANAGER'].includes(user.role);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const fetchCampaigns = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });
        if (!response.ok) throw new Error('Não foi possível carregar as campanhas.');
        const data = await response.json() as Campaign[];
        if (!cancelled) {
          setCampaigns(data);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar campanhas.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchCampaigns();
    return () => { cancelled = true; };
  }, [authFetch, user]);

  const groupCounts: Record<CampaignFilter, number> = { all: campaigns.length, active: 0, draft: 0, scheduled: 0, archived: 0 };
  campaigns.forEach(campaign => { groupCounts[getCampaignGroup(campaign)] += 1; });

  const query = search.trim().toLocaleLowerCase('pt-BR');
  const filteredCampaigns = campaigns.filter(campaign => {
    const matchesStatus = filter === 'all' || getCampaignGroup(campaign) === filter;
    const matchesSearch = !query || `${campaign.name} ${campaign.description ?? ''} ${campaign.slug}`.toLocaleLowerCase('pt-BR').includes(query);
    return matchesStatus && matchesSearch;
  }).sort((first, second) => {
    if (sort === 'oldest') return new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime();
    if (sort === 'ending') return new Date(first.endAt).getTime() - new Date(second.endAt).getTime();
    return new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime();
  });

  const pageSize = 4;
  const totalPages = Math.max(1, Math.ceil(filteredCampaigns.length / pageSize));
  const visibleCampaigns = filteredCampaigns.slice((page - 1) * pageSize, page * pageSize);
  const activeCount = groupCounts.active + groupCounts.scheduled;
  const vehicleCount = campaigns.reduce((total, campaign) => total + (campaign.vehicles?.length ?? 0), 0);

  const updateCampaignStatus = async (campaign: Campaign, status: CampaignStatus) => {
    setBusyCampaignId(campaign.id);
    setError(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns/${campaign.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Não foi possível atualizar a campanha.');
      }
      const updatedCampaign = await response.json() as Campaign;
      setCampaigns(previous => previous.map(item => item.id === campaign.id ? { ...item, ...updatedCampaign } : item));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar campanha.');
    } finally {
      setBusyCampaignId(null);
    }
  };

  const deleteCampaign = async (campaign: Campaign) => {
    if (!window.confirm(`Excluir a campanha “${campaign.name}”? Esta ação não pode ser desfeita.`)) return;
    setBusyCampaignId(campaign.id);
    setError(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns/${campaign.id}`, { method: 'DELETE' });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Não foi possível excluir a campanha.');
      }
      setCampaigns(previous => previous.filter(item => item.id !== campaign.id));
      if ((page - 1) * pageSize >= filteredCampaigns.length - 1) setPage(current => Math.max(1, current - 1));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir campanha.');
    } finally {
      setBusyCampaignId(null);
    }
  };

  const exportCampaigns = () => {
    const rows = [
      ['Nome', 'Status', 'Início', 'Término', 'Veículos'],
      ...filteredCampaigns.map(campaign => [
        campaign.name,
        groupLabels[getCampaignGroup(campaign)],
        formatDate(campaign.startAt),
        formatDate(campaign.endAt),
        String(campaign.vehicles?.length ?? 0),
      ]),
    ];
    const csv = `\uFEFF${rows.map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(';')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'campanhas-revendawebcar.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const shareCampaign = async (campaign: Campaign) => {
    const url = `${window.location.origin}/public/campanhas/${campaign.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setError(null);
    } catch {
      setError('Não foi possível copiar o link. Verifique a permissão da área de transferência.');
    }
  };

  if (loading) {
    return <DashboardLayout><div className="grid min-h-64 place-items-center text-sm text-[#667085]">Carregando campanhas...</div></DashboardLayout>;
  }

  const filters: { id: CampaignFilter; label: string; dot?: string }[] = [
    { id: 'all', label: 'Todas' },
    { id: 'active', label: 'Em andamento', dot: 'bg-emerald-500' },
    { id: 'draft', label: 'Rascunhos', dot: 'bg-amber-500' },
    { id: 'scheduled', label: 'Agendadas', dot: 'bg-blue-500' },
    { id: 'archived', label: 'Encerradas / arquivadas', dot: 'bg-[#667085]' },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
        <header className="flex flex-col gap-4 border-b border-[#e6e8ea] pb-5">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-[#667085]"><span>Canais</span><span>/</span><span className="text-[#b70011]">Campanhas promocionais</span></div>
          <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
            <div>
              <h1 className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold tracking-tight text-[#191c1e] sm:text-3xl">Campanhas promocionais</h1>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-[#667085]">Gerencie feirões, descontos sazonais e os veículos vinculados às suas campanhas.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative min-w-[220px] flex-1 xl:flex-none">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#667085]" />
                <input type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} placeholder="Buscar campanha..." className="h-10 w-full rounded-lg border border-[#e0e3e5] bg-white pl-9 pr-3 text-sm outline-none placeholder:text-[#98a2b3] focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" />
              </label>
              <Button variant="secondary" onClick={exportCampaigns} className="gap-2 border border-[#e0e3e5] bg-white text-[#343a46] hover:bg-[#f2f4f6]"><ArrowDownToLine className="size-4" /> Exportar campanhas</Button>
              {canManage && <Button onClick={() => router.push('/campanhas/new')} className="gap-2 bg-[#dc2626] text-white hover:bg-[#b70011]"><Plus className="size-4" /> Nova campanha</Button>}
            </div>
          </div>
        </header>

        {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-[#f0b8b5] bg-[#fff4f3] p-3 text-sm text-[#93000b]"><span>{error}</span><button type="button" onClick={() => setError(null)} aria-label="Fechar aviso" className="font-bold">×</button></div>}

        <section aria-label="Resumo de campanhas" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="flex min-h-28 flex-col justify-between rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wide text-[#667085]">Campanhas ativas</span><Megaphone className="size-4 text-[#b70011]" /></div>
            <div><p className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e]">{activeCount} <span className="text-sm font-medium">campanhas</span></p><p className="mt-1 text-[10px] text-[#667085]">{groupCounts.draft} rascunhos aguardando</p></div>
          </div>
          <div className="flex min-h-28 flex-col justify-between rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wide text-[#667085]">Leads gerados</span><UsersRound className="size-4 text-[#51596f]" /></div>
            <div><p className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e]">348 leads</p><span className="mt-1 inline-flex rounded bg-[#f2f4f6] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#667085]">Demonstração</span></div>
          </div>
          <div className="flex min-h-28 flex-col justify-between rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wide text-[#667085]">Veículos vinculados</span><CarFront className="size-4 text-[#51596f]" /></div>
            <div><p className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e]">{vehicleCount} veículos</p><p className="mt-1 text-[10px] text-[#667085]">Contagem real das campanhas</p></div>
          </div>
          <div className="flex min-h-28 flex-col justify-between rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wide text-[#667085]">Retorno estimado</span><TrendingUp className="size-4 text-[#b70011]" /></div>
            <div><p className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e]">R$ 1,84 mi</p><span className="mt-1 inline-flex rounded bg-[#f2f4f6] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#667085]">Demonstração</span></div>
          </div>
        </section>

        <section className="flex flex-col gap-3 border-b border-[#e0e3e5] pb-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Filtrar campanhas por status">
            {filters.map(item => (
              <button key={item.id} type="button" role="tab" aria-selected={filter === item.id} onClick={() => { setFilter(item.id); setPage(1); }} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${filter === item.id ? 'bg-[#e0e3e5] text-[#191c1e]' : 'text-[#667085] hover:bg-[#f2f4f6]'}`}>
                {item.dot && <span className={`size-2 rounded-full ${item.dot}`} />}{item.label}<span className={`rounded-full px-1.5 py-0.5 text-[10px] ${filter === item.id ? 'bg-white' : 'bg-[#f2f4f6]'}`}>{groupCounts[item.id]}</span>
              </button>
            ))}
          </div>
          <label className="flex shrink-0 items-center gap-2 text-[10px] text-[#667085]">Ordenar por:
            <select value={sort} onChange={event => setSort(event.target.value as typeof sort)} className="h-9 rounded-lg border border-[#e0e3e5] bg-white px-3 text-xs font-semibold text-[#343a46] outline-none focus:border-[#b70011]">
              <option value="recent">Mais recentes</option><option value="oldest">Mais antigas</option><option value="ending">Prazo de encerramento</option>
            </select>
          </label>
        </section>

        {filteredCampaigns.length === 0 ? (
          <section className="grid min-h-64 place-items-center rounded-xl border border-dashed border-[#cbd1d8] bg-white px-5 text-center">
            <div><Megaphone className="mx-auto size-8 text-[#98a2b3]" /><h2 className="mt-3 text-base font-semibold text-[#343a46]">{campaigns.length ? 'Nenhuma campanha encontrada' : 'Sua primeira campanha começa aqui'}</h2><p className="mt-1 text-sm text-[#667085]">{campaigns.length ? 'Ajuste a busca ou o filtro de status.' : 'Crie uma campanha para destacar veículos do estoque.'}</p>{!campaigns.length && canManage && <Button onClick={() => router.push('/campanhas/new')} className="mt-4 gap-2 bg-[#dc2626] text-white hover:bg-[#b70011]"><Plus className="size-4" /> Criar campanha</Button>}</div>
          </section>
        ) : (
          <div className="flex flex-col gap-3">
            {visibleCampaigns.map((campaign, index) => {
              const group = getCampaignGroup(campaign);
              const metrics = demoPerformance[index % demoPerformance.length];
              const isBusy = busyCampaignId === campaign.id;
              const nextStatus: CampaignStatus | null = group === 'archived'
                ? null
                : group === 'active' || group === 'scheduled' ? 'DRAFT' : 'PUBLISHED';
              const nextAction = nextStatus === 'DRAFT' ? 'Pausar' : 'Publicar';
              return (
                <article key={campaign.id} className="group flex flex-col gap-4 rounded-xl border border-[#e0e3e5] bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition hover:shadow-md xl:flex-row">
                  <Link href={`/campanhas/${campaign.id}`} className="relative h-44 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-[#343a46] to-[#b70011] xl:w-64">
                    {campaign.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={campaign.coverImage} alt={`Capa da campanha ${campaign.name}`} className="size-full object-cover transition duration-500 group-hover:scale-105" />
                    ) : <div className="grid size-full place-items-center text-white/75"><Megaphone className="size-10" /></div>}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-[#343a46]">
                      <span className={`size-1.5 rounded-full ${group === 'active' ? 'bg-emerald-500' : group === 'scheduled' ? 'bg-blue-500' : group === 'draft' ? 'bg-amber-500' : 'bg-[#667085]'}`} />{groupLabels[group]}
                    </span>
                    <div className="absolute bottom-3 left-3 right-3 text-white"><span className="block truncate text-[10px] font-bold uppercase tracking-wide text-white/75">{campaign.vehicles?.length ?? 0} veículos vinculados</span><span className="mt-0.5 block truncate text-xs font-semibold">{campaign.name}</span></div>
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                    <div>
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                        <Link href={`/campanhas/${campaign.id}`} className="group/details min-w-0 flex-1 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626]">
                          <h2 className="[font-family:'Space_Grotesk',sans-serif] text-base font-bold text-[#191c1e] transition-colors group-hover/details:text-[#b70011]">{campaign.name}</h2>
                          <p className="line-clamp-2 text-xs leading-5 text-[#667085] transition-colors group-hover/details:text-[#343a46]">{campaign.description || 'Sem descrição cadastrada.'}</p>
                        </Link>
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#f2f4f6] px-2 py-1 text-[10px] font-semibold text-[#475467]"><CalendarDays className="size-3.5" />{formatDate(campaign.startAt)} até {formatDate(campaign.endAt)}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-md px-2 py-1 text-[10px] font-semibold ${groupStyles[group]}`}>{groupLabels[group]}</span>
                        {(campaign.vehicles ?? []).slice(0, 3).map(vehicle => <span key={vehicle.id} className="rounded-md bg-[#f2f4f6] px-2 py-1 text-[10px] text-[#475467]">{vehicle.brand} {vehicle.model}</span>)}
                        {(campaign.vehicles?.length ?? 0) > 3 && <span className="rounded-md bg-[#f2f4f6] px-2 py-1 text-[10px] text-[#475467]">+{campaign.vehicles.length - 3}</span>}
                      </div>
                    </div>

                    <div className="rounded-lg bg-[#f7f9fb] p-3">
                      <div className="mb-2 flex items-center justify-between"><span className="text-[9px] font-bold uppercase tracking-wide text-[#667085]">Indicadores de campanha</span><span className="rounded bg-white px-1.5 py-0.5 text-[8px] font-bold uppercase text-[#667085]">Demonstração</span></div>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div><span className="block text-[9px] uppercase text-[#667085]">Leads totais</span><span className="text-sm font-bold text-[#191c1e]">{metrics.leads}</span></div>
                        <div><span className="block text-[9px] uppercase text-[#667085]">Vendas</span><span className="text-sm font-bold text-[#b70011]">{metrics.sales}</span></div>
                        <div><span className="block text-[9px] uppercase text-[#667085]">Conversão</span><span className="text-sm font-bold text-[#191c1e]">{metrics.conversion}</span></div>
                        <div><span className="block text-[9px] uppercase text-[#667085]">Custo / lead</span><span className="text-sm font-bold text-[#51596f]">{metrics.costPerLead ? formatPrice(metrics.costPerLead) : '—'}</span></div>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-[#e6e8ea] pt-3 xl:w-40 xl:flex-col xl:items-stretch xl:justify-center xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0">
                    <p className="hidden items-center justify-center gap-1 text-[9px] text-[#667085] xl:flex"><Clock3 className="size-3" />{group === 'draft' ? 'Aguardando publicação' : group === 'scheduled' ? 'Início programado' : group === 'active' ? 'Campanha em andamento' : 'Campanha encerrada'}</p>
                    {canManage && <Button variant="secondary" disabled={isBusy} onClick={() => router.push(`/campanhas/${campaign.id}/edit`)} className="min-h-9 flex-1 gap-1.5 bg-[#f2f4f6] px-3 text-xs text-[#343a46] hover:bg-[#e6e8ea] xl:flex-none"><Pencil className="size-3.5" /> Editar</Button>}
                    <div className="flex flex-1 gap-2 xl:flex-none">
                      {canManage && nextStatus && <Button variant="ghost" disabled={isBusy} onClick={() => void updateCampaignStatus(campaign, nextStatus)} className={`min-h-9 flex-1 gap-1.5 px-3 text-xs ${nextStatus === 'DRAFT' ? 'text-amber-800 hover:bg-amber-50' : 'text-emerald-800 hover:bg-emerald-50'} xl:flex-none`}>{nextStatus === 'DRAFT' ? <CheckCircle2 className="size-3.5" /> : <Megaphone className="size-3.5" />}{isBusy ? 'Salvando' : nextAction}</Button>}
                      <Button variant="ghost" onClick={() => void shareCampaign(campaign)} title="Copiar link público" aria-label="Copiar link público" className="min-h-9 px-3 text-[#667085] hover:bg-[#f2f4f6]"><Share2 className="size-4" /></Button>
                    </div>
                    {canManage && <Button variant="ghost" disabled={isBusy} onClick={() => void deleteCampaign(campaign)} className="min-h-9 gap-1.5 px-3 text-xs text-[#ba1a1a] hover:bg-[#fff1f0] xl:flex-none"><Trash2 className="size-3.5" /> Excluir</Button>}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {filteredCampaigns.length > 0 && (
          <footer className="flex flex-col items-center justify-between gap-3 rounded-xl border border-[#e0e3e5] bg-white p-4 sm:flex-row">
            <p className="text-xs text-[#667085]">Exibindo <strong>{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredCampaigns.length)}</strong> de <strong>{filteredCampaigns.length}</strong> campanhas</p>
            <nav aria-label="Paginação de campanhas" className="flex items-center gap-1">
              <Button variant="ghost" aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage(current => Math.max(1, current - 1))} className="size-9 px-0">‹</Button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(number => <Button key={number} variant={page === number ? 'primary' : 'ghost'} aria-current={page === number ? 'page' : undefined} onClick={() => setPage(number)} className={`size-9 px-0 text-xs ${page === number ? 'bg-[#dc2626] text-white' : ''}`}>{number}</Button>)}
              <Button variant="ghost" aria-label="Próxima página" disabled={page >= totalPages} onClick={() => setPage(current => Math.min(totalPages, current + 1))} className="size-9 px-0">›</Button>
            </nav>
            {canManage && <Link href="/campanhas/new" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#b70011] hover:underline"><Plus className="size-4" /> Nova campanha</Link>}
          </footer>
        )}
      </div>
    </DashboardLayout>
  );
}