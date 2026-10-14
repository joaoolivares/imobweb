'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { Role } from '@/lib/role';
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  Clock3,
  KeyRound,
  Link2,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Store,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';

type Marketplace = 'WEBMOTORS' | 'SOCARRAO';
type MarketplaceConnectionStatus = 'ACTIVE' | 'INACTIVE' | 'ERROR';
type MarketplacePublicationStatus = 'PENDING' | 'SYNCING' | 'PUBLISHED' | 'FAILED' | 'REMOVED';

interface MarketplaceConnection {
  id: string;
  marketplace: Marketplace;
  status: MarketplaceConnectionStatus;
  createdAt: string | Date;
  updatedAt: string | Date;
}

interface MarketplacePublication {
  id: string;
  vehicleId: string;
  marketplace: Marketplace;
  externalId: string | null;
  status: MarketplacePublicationStatus;
  lastSyncAt: string | Date | null;
  errorMessage: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  vehicle: {
    id: string;
    publicSlug: string;
    brand: string;
    model: string;
    version: string | null;
    year: number;
    mileage: number;
    price: number;
  };
}

const marketplaceOptions: Array<{
  id: Marketplace;
  name: string;
  description: string;
  initials: string;
  tone: string;
}> = [
  { id: 'WEBMOTORS', name: 'Webmotors', description: 'Publicações e sincronização de estoque.', initials: 'WM', tone: 'bg-[#d9232e] text-white' },
  { id: 'SOCARRAO', name: 'SóCarrão', description: 'Publicações e sincronização de estoque.', initials: 'SC', tone: 'bg-[#167d82] text-white' },
];

const publicationStatusLabels: Record<MarketplacePublicationStatus, string> = {
  PENDING: 'Pendente',
  SYNCING: 'Sincronizando',
  PUBLISHED: 'Publicado',
  FAILED: 'Falha',
  REMOVED: 'Removido',
};

const publicationStatusStyles: Record<MarketplacePublicationStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-800',
  SYNCING: 'bg-blue-50 text-blue-800',
  PUBLISHED: 'bg-emerald-50 text-emerald-800',
  FAILED: 'bg-red-50 text-red-800',
  REMOVED: 'bg-[#eceef0] text-[#667085]',
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function formatDate(value: string | Date | null) {
  if (!value) return 'Sem sincronização';
  return new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export default function MarketplacesPage() {
  const { user, fetch: authFetch } = useAuth();
  const canManageConnections = user?.role === Role.OWNER || user?.role === Role.ADMIN;
  const canManagePublications = user?.role !== Role.SELLER;
  const [connections, setConnections] = useState<MarketplaceConnection[]>([]);
  const [publications, setPublications] = useState<MarketplacePublication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'connections' | 'publications'>('connections');
  const [selectedMarketplace, setSelectedMarketplace] = useState<Marketplace | null>(null);
  const [connectionMarketplace, setConnectionMarketplace] = useState<Marketplace | null>(null);
  const [quickMarketplace, setQuickMarketplace] = useState<Marketplace>('WEBMOTORS');
  const [search, setSearch] = useState('');
  const [connectionFilter, setConnectionFilter] = useState<'ALL' | 'CONNECTED' | 'AVAILABLE'>('ALL');
  const [credentials, setCredentials] = useState({ clientId: '', clientSecret: '', dealerId: '' });
  const [savingConnection, setSavingConnection] = useState(false);
  const [busyPublicationId, setBusyPublicationId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const loadData = async () => {
      try {
        const connectionsRequest = canManageConnections
          ? authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/marketplace-connections`)
          : Promise.resolve(null);
        const [connectionsResponse, publicationsResponse] = await Promise.all([
          connectionsRequest,
          authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/marketplace-publications`),
        ]);
        if (connectionsResponse && !connectionsResponse.ok) {
          throw new Error('Não foi possível carregar as conexões.');
        }
        if (!publicationsResponse.ok) {
          throw new Error('Não foi possível carregar as publicações.');
        }
        const connectionData = connectionsResponse ? await connectionsResponse.json() : [];
        const publicationData = await publicationsResponse.json();
        if (!cancelled) {
          setConnections(connectionData);
          setPublications(publicationData);
          setError(null);
        }
      } catch (cause: unknown) {
        if (!cancelled) setError(errorMessage(cause, 'Erro ao carregar marketplaces.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadData();
    return () => { cancelled = true; };
  }, [authFetch, canManageConnections, user]);

  const refreshConnections = async () => {
    const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/marketplace-connections`);
    if (!response.ok) throw new Error('Não foi possível atualizar as conexões.');
    setConnections(await response.json());
  };

  const refreshPublications = async () => {
    const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/marketplace-publications`);
    if (!response.ok) throw new Error('Não foi possível atualizar as publicações.');
    setPublications(await response.json());
  };

  const handleSaveConnection = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!connectionMarketplace) return;
    const credentialValues = Object.fromEntries(
      Object.entries(credentials).filter(([, value]) => value.trim())
    );
    setSavingConnection(true);
    setError(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/marketplace-connections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ marketplace: connectionMarketplace, credentials: credentialValues }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Não foi possível salvar as credenciais.');
      }
      await refreshConnections();
      setConnectionMarketplace(null);
      setCredentials({ clientId: '', clientSecret: '', dealerId: '' });
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'Erro ao salvar as credenciais.'));
    } finally {
      setSavingConnection(false);
    }
  };

  const handleRemoveConnection = async (marketplace: Marketplace) => {
    const name = marketplaceOptions.find(item => item.id === marketplace)?.name ?? marketplace;
    if (!window.confirm(`Remover a conexão com ${name}?`)) return;
    setError(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/marketplace-connections/${marketplace}`, { method: 'DELETE' });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Não foi possível remover a conexão.');
      }
      await refreshConnections();
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'Erro ao remover a conexão.'));
    }
  };

  const runPublicationAction = async (publication: MarketplacePublication, action: 'publish' | 'update' | 'remove' | 'status') => {
    const key = `${publication.vehicleId}:${publication.marketplace}`;
    setBusyPublicationId(key);
    setError(null);
    const baseUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/${publication.vehicleId}/marketplaces/${publication.marketplace}`;
    const url = action === 'publish' ? `${baseUrl}/publish` : action === 'status' ? `${baseUrl}/status` : baseUrl;
    const method = action === 'publish' ? 'POST' : action === 'update' ? 'PATCH' : action === 'remove' ? 'DELETE' : 'GET';
    try {
      const response = await authFetch(url, { method });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'A operação no marketplace falhou.');
      }
      await refreshPublications();
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'Erro ao atualizar a publicação.'));
    } finally {
      setBusyPublicationId(null);
    }
  };

  const connectionByMarketplace = new Map(connections.map(connection => [connection.marketplace, connection]));
  const connectedCount = connections.filter(connection => connection.status === 'ACTIVE').length;
  const publishedCount = publications.filter(publication => publication.status === 'PUBLISHED').length;
  const failedCount = publications.filter(publication => publication.status === 'FAILED').length;
  const latestSync = publications
    .map(publication => publication.lastSyncAt ? new Date(publication.lastSyncAt).getTime() : 0)
    .filter(timestamp => timestamp > 0)
    .sort((first, second) => second - first)[0];
  const searchTerm = search.trim().toLocaleLowerCase('pt-BR');
  const filteredMarketplaces = marketplaceOptions.filter(marketplace => {
    const connection = connectionByMarketplace.get(marketplace.id);
    const matchesFilter = connectionFilter === 'ALL'
      || (connectionFilter === 'CONNECTED' && Boolean(connection))
      || (connectionFilter === 'AVAILABLE' && !connection);
    const matchesSearch = !searchTerm || `${marketplace.name} ${marketplace.description}`.toLocaleLowerCase('pt-BR').includes(searchTerm);
    return matchesFilter && matchesSearch;
  });
  const filteredPublications = publications.filter(publication => {
    const matchesMarketplace = !selectedMarketplace || publication.marketplace === selectedMarketplace;
    const vehicleName = `${publication.vehicle.brand} ${publication.vehicle.model} ${publication.vehicle.version ?? ''}`;
    const matchesSearch = !searchTerm || `${vehicleName} ${publication.marketplace} ${publication.status}`.toLocaleLowerCase('pt-BR').includes(searchTerm);
    return matchesMarketplace && matchesSearch;
  });

  const exportPublications = () => {
    const rows = [
      ['Veículo', 'Marketplace', 'Status', 'ID externo', 'Última sincronização', 'Erro'],
      ...filteredPublications.map(publication => [
        `${publication.vehicle.brand} ${publication.vehicle.model} ${publication.vehicle.year}`,
        publication.marketplace,
        publicationStatusLabels[publication.status],
        publication.externalId ?? '',
        publication.lastSyncAt ? new Date(publication.lastSyncAt).toLocaleString('pt-BR') : '',
        publication.errorMessage ?? '',
      ]),
    ];
    const csv = `\uFEFF${rows.map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(';')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'publicacoes-marketplaces.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <DashboardLayout><div className="grid min-h-64 place-items-center text-sm text-[#667085]">Carregando marketplaces...</div></DashboardLayout>;
  }

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
        <header className="flex flex-col gap-4 border-b border-[#e6e8ea] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-[#667085]"><span>Canais</span><span>/</span><span className="text-[#b70011]">Marketplaces</span></nav>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#f2f4f6] px-3 py-1 text-[10px] font-semibold text-[#475467]"><span className="size-1.5 rounded-full bg-[#b70011]" />{connectedCount} de {marketplaceOptions.length} credenciais ativas</span>
          </div>
          <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
            <div><h1 className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e] sm:text-3xl">Marketplaces</h1><p className="mt-1 max-w-2xl text-sm leading-6 text-[#667085]">Gerencie conexões e publicações do estoque nos canais disponíveis.</p></div>
            <div className="inline-flex self-start rounded-lg bg-[#eceef0] p-1" role="tablist" aria-label="Seção de marketplaces">
              <button type="button" role="tab" aria-selected={activeTab === 'connections'} onClick={() => { setActiveTab('connections'); setSearch(''); }} className={`rounded-md px-3 py-2 text-xs font-semibold transition ${activeTab === 'connections' ? 'bg-white text-[#b70011] shadow-sm' : 'text-[#667085] hover:text-[#191c1e]'}`}><Store className="mr-1.5 inline size-3.5" />Conexões <span className="ml-1 rounded-full bg-[#f2f4f6] px-1.5 py-0.5 text-[9px]">{connections.length}/{marketplaceOptions.length}</span></button>
              <button type="button" role="tab" aria-selected={activeTab === 'publications'} onClick={() => { setActiveTab('publications'); setSearch(''); }} className={`rounded-md px-3 py-2 text-xs font-semibold transition ${activeTab === 'publications' ? 'bg-white text-[#b70011] shadow-sm' : 'text-[#667085] hover:text-[#191c1e]'}`}><RefreshCw className="mr-1.5 inline size-3.5" />Publicações &amp; logs</button>
            </div>
          </div>
        </header>

        {error && <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-[#f0b8b5] bg-[#fff4f3] p-3 text-sm text-[#93000b]"><span>{error}</span><button type="button" aria-label="Fechar aviso" onClick={() => setError(null)} className="grid size-6 place-items-center"><X className="size-4" /></button></div>}

        <section aria-label="Resumo de marketplaces" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="flex min-h-28 flex-col justify-between rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]"><div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wide text-[#667085]">Canais com credenciais</span><KeyRound className="size-4 text-[#b70011]" /></div><div><p className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e]">{connectedCount}<span className="ml-1 text-sm font-medium text-[#667085]">/ {marketplaceOptions.length}</span></p><p className="text-[10px] text-[#667085]">Integrações configuradas</p></div></div>
          <div className="flex min-h-28 flex-col justify-between rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]"><div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wide text-[#667085]">Veículos publicados</span><Store className="size-4 text-[#51596f]" /></div><div><p className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e]">{publishedCount}</p><p className="text-[10px] text-[#667085]">Publicações com status publicado</p></div></div>
          <div className="flex min-h-28 flex-col justify-between rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]"><div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wide text-[#667085]">Falhas de publicação</span><XCircle className="size-4 text-[#ba1a1a]" /></div><div><p className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e]">{failedCount}</p><p className="text-[10px] text-[#667085]">Aguardando correção ou nova tentativa</p></div></div>
          <div className="flex min-h-28 flex-col justify-between rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]"><div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wide text-[#667085]">Última sincronização</span><Clock3 className="size-4 text-emerald-700" /></div><div><p className="text-base font-bold text-[#191c1e]">{latestSync ? new Date(latestSync).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Sem sincronização'}</p><p className="text-[10px] text-[#667085]">Baseado nas publicações registradas</p></div></div>
        </section>

        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><ShieldCheck className="mt-0.5 size-4 shrink-0" /><p>As credenciais podem ser registradas com segurança. Os adapters dos portais ainda precisam ser habilitados no backend para confirmar conexão e publicar anúncios.</p></div>

        <section className="flex flex-col gap-3 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative block min-w-[220px]"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#667085]" /><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={activeTab === 'connections' ? 'Buscar marketplace...' : 'Buscar veículo ou canal...'} className="h-10 w-full rounded-lg border border-[#e0e3e5] bg-[#f7f9fb] pl-9 pr-3 text-xs outline-none placeholder:text-[#98a2b3] focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /></label>
            {activeTab === 'connections' ? <div className="flex items-center gap-1.5 overflow-x-auto">{[['ALL', 'Todos'], ['CONNECTED', 'Configurados'], ['AVAILABLE', 'Disponíveis']].map(([key, label]) => <button key={key} type="button" aria-pressed={connectionFilter === key} onClick={() => setConnectionFilter(key as typeof connectionFilter)} className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold transition ${connectionFilter === key ? 'bg-[#b70011] text-white' : 'bg-[#f2f4f6] text-[#667085] hover:text-[#191c1e]'}`}>{label}{key === 'ALL' ? ` (${marketplaceOptions.length})` : key === 'CONNECTED' ? ` (${connections.length})` : ` (${Math.max(0, marketplaceOptions.length - connections.length)})`}</button>)}</div> : <select aria-label="Filtrar por marketplace" value={selectedMarketplace ?? ''} onChange={event => setSelectedMarketplace(event.target.value ? event.target.value as Marketplace : null)} className="h-10 rounded-lg border border-[#e0e3e5] bg-[#f7f9fb] px-3 text-xs text-[#343a46] outline-none focus:border-[#b70011]"><option value="">Todos os marketplaces</option>{marketplaceOptions.map(marketplace => <option key={marketplace.id} value={marketplace.id}>{marketplace.name}</option>)}</select>}
          </div>
          {activeTab === 'connections' ? canManageConnections && <Button onClick={() => setConnectionMarketplace(quickMarketplace)} className="gap-2 self-start bg-[#b70011] text-white hover:bg-[#99000e]"><Link2 className="size-4" /> Adicionar conexão</Button> : <Button variant="secondary" onClick={exportPublications} className="gap-2 self-start border border-[#e0e3e5] bg-white text-[#343a46]"><ArrowDownToLine className="size-4" /> Exportar publicações</Button>}
        </section>

        {activeTab === 'connections' ? <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredMarketplaces.map(marketplace => {
              const connection = connectionByMarketplace.get(marketplace.id);
              const marketplacePublications = publications.filter(publication => publication.marketplace === marketplace.id);
              const marketplacePublished = marketplacePublications.filter(publication => publication.status === 'PUBLISHED').length;
              const marketplaceFailed = marketplacePublications.filter(publication => publication.status === 'FAILED').length;
              const latestMarketplaceSync = marketplacePublications.map(publication => publication.lastSyncAt ? new Date(publication.lastSyncAt).getTime() : 0).filter(timestamp => timestamp > 0).sort((a, b) => b - a)[0];
              const badgeClass = connection?.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-800' : connection?.status === 'ERROR' ? 'bg-red-50 text-red-800' : connection ? 'bg-amber-50 text-amber-800' : 'bg-[#eceef0] text-[#667085]';
              const stateLabel = connection?.status === 'ACTIVE' ? 'Credenciais salvas' : connection?.status === 'ERROR' ? 'Erro' : connection ? 'Inativo' : 'Disponível';
              return <article key={marketplace.id} className="flex min-w-0 flex-col justify-between rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition hover:shadow-md">
                <div>
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3"><span className={`grid size-11 shrink-0 place-items-center rounded-lg text-sm font-bold ${marketplace.tone}`}>{marketplace.initials}</span><span className="min-w-0"><span className="block truncate [font-family:'Space_Grotesk',sans-serif] text-base font-semibold text-[#191c1e]">{marketplace.name}</span><span className="block text-[10px] text-[#667085]">{marketplace.description}</span></span></div>
                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-bold ${badgeClass}`}><span className={`size-1.5 rounded-full ${connection?.status === 'ACTIVE' ? 'bg-emerald-600' : connection?.status === 'ERROR' ? 'bg-red-600' : connection ? 'bg-amber-500' : 'bg-[#98a2b3]'}`} />{stateLabel}</span>
                  </div>
                  <div className="mb-4 flex items-center justify-between rounded-lg bg-[#f7f9fb] p-3"><div><span className="block text-[9px] font-bold uppercase text-[#667085]">Veículos publicados</span><span className="text-lg font-bold text-[#191c1e]">{marketplacePublished}</span></div><div className="text-right"><span className="block text-[9px] font-bold uppercase text-[#667085]">Falhas</span><span className={`text-lg font-bold ${marketplaceFailed ? 'text-[#ba1a1a]' : 'text-[#191c1e]'}`}>{marketplaceFailed}</span></div></div>
                  <dl className="space-y-2 text-xs"><div className="flex justify-between gap-3"><dt className="text-[#667085]">Publicações registradas</dt><dd className="font-semibold text-[#343a46]">{marketplacePublications.length}</dd></div><div className="flex justify-between gap-3"><dt className="text-[#667085]">Última sincronização</dt><dd className="text-right font-semibold text-[#343a46]">{latestMarketplaceSync ? new Date(latestMarketplaceSync).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Sem sincronização'}</dd></div>{connection && <div className="flex justify-between gap-3"><dt className="text-[#667085]">Credenciais atualizadas</dt><dd className="text-right font-semibold text-[#343a46]">{new Date(connection.updatedAt).toLocaleDateString('pt-BR')}</dd></div>}</dl>
                </div>
                <div className="mt-5 flex flex-wrap gap-2 border-t border-[#eef0f2] pt-4">{connection ? <>{canManageConnections && <Button variant="secondary" onClick={() => setConnectionMarketplace(marketplace.id)} className="min-h-9 flex-1 gap-1.5 border border-[#e0e3e5] bg-white px-3 text-xs text-[#343a46]"><Settings2 className="size-3.5" /> Atualizar credenciais</Button>}{canManageConnections && <Button variant="ghost" onClick={() => void handleRemoveConnection(marketplace.id)} aria-label={`Remover ${marketplace.name}`} className="min-h-9 px-3 text-[#ba1a1a] hover:bg-[#fff1f0]"><Trash2 className="size-4" /></Button>}</> : canManageConnections ? <Button onClick={() => setConnectionMarketplace(marketplace.id)} className="min-h-9 w-full gap-2 bg-[#b70011] text-white hover:bg-[#99000e]"><Link2 className="size-4" /> Conectar canal</Button> : <span className="text-xs text-[#667085]">Apenas proprietários e administradores podem configurar conexões.</span>}</div>
              </article>;
            })}
          </section>
          {!filteredMarketplaces.length && <section className="grid min-h-48 place-items-center rounded-xl border border-dashed border-[#cbd1d8] bg-white text-sm text-[#667085]">Nenhum marketplace corresponde à busca.</section>}
          {canManageConnections && <section className="flex flex-col gap-4 rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:flex-row sm:items-center sm:justify-between"><div><h2 className="[font-family:'Space_Grotesk',sans-serif] text-base font-semibold text-[#191c1e]">Nova conexão rápida</h2><p className="mt-1 text-xs text-[#667085]">Escolha um canal para registrar credenciais.</p></div><div className="flex flex-col gap-2 sm:flex-row"><select value={quickMarketplace} onChange={event => setQuickMarketplace(event.target.value as Marketplace)} className="h-10 rounded-lg border border-[#e0e3e5] bg-[#f7f9fb] px-3 text-xs text-[#343a46]"><option value="WEBMOTORS">Webmotors</option><option value="SOCARRAO">SóCarrão</option></select><Button onClick={() => setConnectionMarketplace(quickMarketplace)} className="gap-2 bg-[#b70011] text-white hover:bg-[#99000e]"><Link2 className="size-4" /> Iniciar conexão</Button></div></section>}
        </> : <section className="overflow-hidden rounded-xl border border-[#e0e3e5] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]"><div className="flex flex-col gap-1 border-b border-[#e6e8ea] p-5"><h2 className="[font-family:'Space_Grotesk',sans-serif] text-base font-semibold text-[#191c1e]">Publicações e sincronização</h2><p className="text-xs text-[#667085]">Acompanhe o resultado das operações registradas por canal.</p></div>{filteredPublications.length ? <div className="divide-y divide-[#eef0f2]">{filteredPublications.map(publication => { const operationKey = `${publication.vehicleId}:${publication.marketplace}`; const busy = busyPublicationId === operationKey; return <article key={publication.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-sm font-bold text-[#191c1e]">{publication.vehicle.brand} {publication.vehicle.model} {publication.vehicle.version ?? ''}</h3><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${publicationStatusStyles[publication.status]}`}>{publicationStatusLabels[publication.status]}</span></div><div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[#667085]"><span>{marketplaceOptions.find(marketplace => marketplace.id === publication.marketplace)?.name ?? publication.marketplace}</span><span>{publication.vehicle.year} · {Number(publication.vehicle.mileage).toLocaleString('pt-BR')} km</span><span>{publication.externalId ? `ID ${publication.externalId}` : 'Sem ID externo'}</span><span>{formatDate(publication.lastSyncAt)}</span></div>{publication.errorMessage && <p className="mt-2 rounded-md bg-[#fff4f3] px-3 py-2 text-xs text-[#93000b]">{publication.errorMessage}</p>}</div><div className="flex flex-wrap gap-2 sm:justify-end"><Button variant="secondary" onClick={() => void runPublicationAction(publication, 'status')} disabled={busy} className="min-h-9 gap-1.5 border border-[#e0e3e5] bg-white px-3 text-xs text-[#343a46]"><RefreshCw className={`size-3.5 ${busy ? 'animate-spin' : ''}`} /> Consultar</Button>{canManagePublications && publication.status !== 'PUBLISHED' && <Button onClick={() => void runPublicationAction(publication, 'publish')} disabled={busy} className="min-h-9 gap-1.5 bg-[#b70011] px-3 text-xs text-white hover:bg-[#99000e]"><ArrowRight className="size-3.5" /> Publicar</Button>}{canManagePublications && publication.externalId && <><Button variant="secondary" onClick={() => void runPublicationAction(publication, 'update')} disabled={busy} className="min-h-9 gap-1.5 border border-[#e0e3e5] bg-white px-3 text-xs text-[#343a46]">Atualizar</Button><Button variant="ghost" onClick={() => void runPublicationAction(publication, 'remove')} disabled={busy} aria-label="Remover publicação" className="min-h-9 px-3 text-[#ba1a1a]"><Trash2 className="size-4" /></Button></>}</div></article>;})}</div> : <div className="grid min-h-56 place-items-center px-5 text-center"><div><Activity className="mx-auto size-8 text-[#98a2b3]" /><h3 className="mt-3 text-sm font-semibold text-[#343a46]">Nenhuma publicação encontrada</h3><p className="mt-1 text-xs text-[#667085]">As publicações dos veículos aparecerão aqui.</p></div></div>}</section>}

        {connectionMarketplace && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#191c1e]/45 p-4 backdrop-blur-sm" onMouseDown={event => { if (event.target === event.currentTarget) setConnectionMarketplace(null); }}><section role="dialog" aria-modal="true" aria-labelledby="marketplace-dialog-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#e0e3e5] bg-white shadow-2xl"><header className="flex items-center justify-between border-b border-[#e6e8ea] bg-[#f7f9fb] p-5"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-lg bg-[#fff1f0] text-[#b70011]"><KeyRound className="size-5" /></span><span><h2 id="marketplace-dialog-title" className="[font-family:'Space_Grotesk',sans-serif] text-base font-semibold text-[#191c1e]">{connections.some(connection => connection.marketplace === connectionMarketplace) ? 'Atualizar credenciais' : 'Conectar marketplace'}</h2><p className="text-xs text-[#667085]">{marketplaceOptions.find(marketplace => marketplace.id === connectionMarketplace)?.name}</p></span></div><button type="button" onClick={() => setConnectionMarketplace(null)} aria-label="Fechar" className="grid size-9 place-items-center rounded-lg text-[#667085] hover:bg-[#eceef0]"><X className="size-4" /></button></header><form onSubmit={handleSaveConnection} className="space-y-4 p-5"><label className="block space-y-1.5"><span className="text-xs font-semibold text-[#343a46]">Marketplace</span><select value={connectionMarketplace} onChange={event => setConnectionMarketplace(event.target.value as Marketplace)} className="h-10 w-full rounded-lg border border-[#e0e3e5] bg-white px-3 text-sm text-[#191c1e]"><option value="WEBMOTORS">Webmotors</option><option value="SOCARRAO">SóCarrão</option></select></label><label className="block space-y-1.5"><span className="text-xs font-semibold text-[#343a46]">Client ID / API Key</span><input autoComplete="off" value={credentials.clientId} onChange={event => setCredentials(current => ({ ...current, clientId: event.target.value }))} required className="h-10 w-full rounded-lg border border-[#e0e3e5] px-3 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /></label><label className="block space-y-1.5"><span className="text-xs font-semibold text-[#343a46]">Client Secret</span><input autoComplete="new-password" type="password" value={credentials.clientSecret} onChange={event => setCredentials(current => ({ ...current, clientSecret: event.target.value }))} required className="h-10 w-full rounded-lg border border-[#e0e3e5] px-3 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /></label><label className="block space-y-1.5"><span className="text-xs font-semibold text-[#343a46]">Dealer ID</span><input autoComplete="off" value={credentials.dealerId} onChange={event => setCredentials(current => ({ ...current, dealerId: event.target.value }))} className="h-10 w-full rounded-lg border border-[#e0e3e5] px-3 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /></label><p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] leading-5 text-amber-900"><ShieldCheck className="mt-0.5 size-4 shrink-0" />As credenciais são armazenadas criptografadas. A publicação externa depende da habilitação do adapter deste canal.</p><footer className="flex justify-end gap-2 border-t border-[#eef0f2] pt-4"><Button type="button" variant="secondary" onClick={() => setConnectionMarketplace(null)} className="border border-[#e0e3e5] bg-white text-[#343a46]">Cancelar</Button><Button type="submit" disabled={savingConnection} className="gap-2 bg-[#b70011] text-white hover:bg-[#99000e]"><KeyRound className="size-4" />{savingConnection ? 'Salvando...' : 'Salvar credenciais'}</Button></footer></form></section></div>}
      </div>
    </DashboardLayout>
  );
}
