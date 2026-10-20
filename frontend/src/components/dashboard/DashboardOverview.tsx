'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  ArrowRight,
  BadgePercent,
  Building2,
  CarFront,
  CircleDollarSign,
  HandCoins,
  Megaphone,
  MessageSquareText,
  Plus,
  Search,
  SlidersHorizontal,
  TrendingUp,
  WalletCards,
} from 'lucide-react';
import { useAuth } from '@/lib/authContext';

const formatCurrency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

function parseFipeAmount(price: string): number | null {
  const normalized = price.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
}

function parseCurrencyInput(value: string): number | null {
  const normalized = value.replace(/[^\d.,]/g, '');
  if (!normalized) return null;
  const decimalIndex = Math.max(normalized.lastIndexOf(','), normalized.lastIndexOf('.'));
  if (decimalIndex < 0) return Math.round(Number(normalized) * 100);
  const whole = normalized.slice(0, decimalIndex).replace(/[.,]/g, '') || '0';
  const fraction = normalized.slice(decimalIndex + 1).replace(/[.,]/g, '');
  const amount = Number(`${whole}.${fraction}`);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}

function formatChange(value: number | null) {
  if (value === null) return 'Sem histórico do mês anterior';
  return `${value > 0 ? '+' : ''}${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% vs. mês anterior`;
}

async function fetchDashboardData(
  authFetch: (input: RequestInfo, init?: RequestInit) => Promise<Response>,
  apiUrl: string
) {
  const [overviewResponse, leadsResponse, featuredResponse] = await Promise.all([
    authFetch(`${apiUrl}/dashboard/overview`),
    authFetch(`${apiUrl}/dashboard/leads`),
    authFetch(`${apiUrl}/dashboard/featured-vehicles`),
  ]);
  if (!overviewResponse.ok) throw new Error('Não foi possível carregar os indicadores.');
  if (!leadsResponse.ok) throw new Error('Não foi possível carregar os leads.');
  if (!featuredResponse.ok) throw new Error('Não foi possível carregar os destaques do estoque.');
  return {
    overview: await overviewResponse.json() as DashboardOverviewData,
    leads: await leadsResponse.json() as DashboardLead[],
    featured: await featuredResponse.json() as DashboardFeaturedVehiclesResponse,
  };
}

type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'PROPOSAL' | 'WON' | 'LOST';

interface DashboardOverviewData {
  stock: { total: number; available: number; preparing: number; reserved: number };
  campaigns: { activeCount: number };
  sales: {
    count: number;
    previousCount: number;
    countChangePercent: number | null;
    averageTicket: number | null;
    averageTicketChangePercent: number | null;
  };
  leads: { activeCount: number; requiresActionCount: number };
}

interface DashboardLead {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  status: LeadStatus;
  needsAction: boolean;
  createdAt: string;
  vehicle: { brand: string; model: string; year: number } | null;
}

interface DashboardVehicleOption {
  id: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  status: string;
}

interface FipeOption {
  code: string;
  name: string;
}

interface FipePrice {
  brand: string;
  model: string;
  modelYear: number;
  price: string;
  codeFipe: string;
  referenceMonth: string;
  fuel: string;
}

interface DashboardFeaturedVehicle extends DashboardVehicleOption {
  version: string | null;
  modelYear: number;
  mileage: number;
  fuelType: string;
  transmission: string;
  viewCount: number;
  imageUrl: string | null;
  selection: 'VIEWS' | 'RANDOM';
}

interface DashboardFeaturedVehiclesResponse {
  source: 'VIEWS' | 'RANDOM' | 'MIXED';
  vehicles: DashboardFeaturedVehicle[];
}

type SalesChartRangeKey = 'daily' | 'weekly' | 'monthly' | 'quarterly';

interface SalesChartBucket {
  label: string;
  revenue: number;
  salesCount: number;
}

interface SalesHistoryData {
  range: SalesChartRangeKey;
  current: SalesChartBucket[];
  previous: SalesChartBucket[];
  currentRevenue: number;
  previousRevenue: number;
  currentSalesCount: number;
  previousSalesCount: number;
}

const chartRanges = [
  { label: 'Diário', key: 'daily' },
  { label: 'Semanal', key: 'weekly' },
  { label: 'Mensal', key: 'monthly' },
  { label: 'Trimestre', key: 'quarterly' },
] as const;

function createChartPath(buckets: SalesChartBucket[], maxRevenue: number) {
  if (!buckets.length) return '';
  const left = 20;
  const right = 680;
  const top = 20;
  const bottom = 200;
  const xStep = buckets.length > 1 ? (right - left) / (buckets.length - 1) : 0;
  return buckets.map((bucket, index) => {
    const x = left + xStep * index;
    const y = bottom - (bucket.revenue / maxRevenue) * (bottom - top);
    return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}

const quickLinks = [
  { eyebrow: 'Inventário', title: 'Veículos', description: 'Gerencie o estoque, preços e fotos dos veículos.', metric: '48 unidades ativas', href: '/veiculos', icon: CarFront },
  { eyebrow: 'Marketing', title: 'Campanhas', description: 'Acompanhe promoções e anúncios multicanais.', metric: '', href: '/campanhas', icon: Megaphone },
  { eyebrow: 'Organização', title: 'Lojas & acessos', description: 'Configure sua loja e gerencie os usuários.', metric: 'Concessionária matriz', href: '/settings', icon: Building2 },
];

export function DashboardOverview() {
  const { user, merchants, fetch: authFetch } = useAuth();
  const router = useRouter();
  const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const bffApiUrl = process.env.NEXT_PUBLIC_BFF_BASE_URL || 'http://localhost:3002';
  const activeMerchant = merchants.find(merchant => merchant.idSeller === user?.tenantId);
  const [overviewData, setOverviewData] = useState<DashboardOverviewData | null>(null);
  const [recentLeads, setRecentLeads] = useState<DashboardLead[]>([]);
  const [featuredVehicleData, setFeaturedVehicleData] = useState<DashboardFeaturedVehiclesResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [leadFormOpen, setLeadFormOpen] = useState(false);
  const [leadForm, setLeadForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [savingLead, setSavingLead] = useState(false);
  const [saleFormOpen, setSaleFormOpen] = useState(false);
  const [saleVehicles, setSaleVehicles] = useState<DashboardVehicleOption[]>([]);
  const [saleVehiclesLoading, setSaleVehiclesLoading] = useState(false);
  const [saleVehicleId, setSaleVehicleId] = useState('');
  const [saleAmountInput, setSaleAmountInput] = useState('');
  const [savingSale, setSavingSale] = useState(false);
  const [overviewPeriod, setOverviewPeriod] = useState('Últimos 30 dias');
  const [chartRange, setChartRange] = useState<(typeof chartRanges)[number]['label']>('Semanal');
  const [salesHistory, setSalesHistory] = useState<SalesHistoryData | null>(null);
  const [salesHistoryLoading, setSalesHistoryLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [vehicleValue, setVehicleValue] = useState('');
  const [downPaymentPercent, setDownPaymentPercent] = useState('30');
  const [term, setTerm] = useState('48');
  const [fipeBrands, setFipeBrands] = useState<FipeOption[]>([]);
  const [fipeModels, setFipeModels] = useState<FipeOption[]>([]);
  const [fipeYears, setFipeYears] = useState<FipeOption[]>([]);
  const [fipeBrandCode, setFipeBrandCode] = useState('');
  const [fipeModelCode, setFipeModelCode] = useState('');
  const [fipeYearCode, setFipeYearCode] = useState('');
  const [fipePrice, setFipePrice] = useState<FipePrice | null>(null);
  const [fipeLoading, setFipeLoading] = useState(false);
  const [fipeError, setFipeError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const loadFipeBrands = async () => {
      try {
        const response = await authFetch(`${bffApiUrl}/fipe/cars/brands`);
        if (!response.ok) throw new Error('Não foi possível carregar as marcas FIPE.');
        const brands = await response.json() as FipeOption[];
        if (!cancelled) setFipeBrands(brands);
      } catch (cause: unknown) {
        if (!cancelled) setFipeError(cause instanceof Error ? cause.message : 'Erro ao carregar a FIPE.');
      }
    };
    void loadFipeBrands();
    return () => { cancelled = true; };
  }, [authFetch, bffApiUrl, user]);

  const handleFipeBrandChange = async (brandCode: string) => {
    setFipeBrandCode(brandCode);
    setFipeModelCode('');
    setFipeYearCode('');
    setFipeModels([]);
    setFipeYears([]);
    setFipePrice(null);
    if (!brandCode) return;
    setFipeLoading(true);
    setFipeError(null);
    try {
      const response = await authFetch(`${bffApiUrl}/fipe/cars/brands/${encodeURIComponent(brandCode)}/models`);
      if (!response.ok) throw new Error('Não foi possível carregar os modelos FIPE.');
      setFipeModels(await response.json());
    } catch (cause: unknown) {
      setFipeError(cause instanceof Error ? cause.message : 'Erro ao carregar modelos FIPE.');
    } finally {
      setFipeLoading(false);
    }
  };

  const handleFipeModelChange = async (modelCode: string) => {
    setFipeModelCode(modelCode);
    setFipeYearCode('');
    setFipeYears([]);
    setFipePrice(null);
    if (!fipeBrandCode || !modelCode) return;
    setFipeLoading(true);
    setFipeError(null);
    try {
      const response = await authFetch(`${bffApiUrl}/fipe/cars/brands/${encodeURIComponent(fipeBrandCode)}/models/${encodeURIComponent(modelCode)}/years`);
      if (!response.ok) throw new Error('Não foi possível carregar os anos-modelo FIPE.');
      setFipeYears(await response.json());
    } catch (cause: unknown) {
      setFipeError(cause instanceof Error ? cause.message : 'Erro ao carregar anos FIPE.');
    } finally {
      setFipeLoading(false);
    }
  };

  const handleFipeYearChange = async (yearCode: string) => {
    setFipeYearCode(yearCode);
    setFipePrice(null);
    if (!fipeBrandCode || !fipeModelCode || !yearCode) return;
    setFipeLoading(true);
    setFipeError(null);
    try {
      const response = await authFetch(`${bffApiUrl}/fipe/cars/brands/${encodeURIComponent(fipeBrandCode)}/models/${encodeURIComponent(fipeModelCode)}/years/${encodeURIComponent(yearCode)}`);
      if (!response.ok) throw new Error('Não foi possível consultar o preço FIPE.');
      const result = await response.json() as FipePrice;
      const amount = parseFipeAmount(result.price);
      if (amount === null) throw new Error('A FIPE retornou um preço inválido.');
      setFipePrice(result);
      setVehicleValue(String(amount));
    } catch (cause: unknown) {
      setFipeError(cause instanceof Error ? cause.message : 'Erro ao consultar a FIPE.');
    } finally {
      setFipeLoading(false);
    }
  };

  const refreshDashboardData = async () => {
    const data = await fetchDashboardData(authFetch, apiUrl ?? '');
    setOverviewData(data.overview);
    setRecentLeads(data.leads);
    setFeaturedVehicleData(data.featured);
    setOverviewError(null);
  };

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void fetchDashboardData(authFetch, apiUrl ?? '')
      .then(data => {
        if (!cancelled) {
          setOverviewData(data.overview);
          setRecentLeads(data.leads);
          setFeaturedVehicleData(data.featured);
          setOverviewError(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setOverviewError(error instanceof Error ? error.message : 'Erro ao carregar painel.');
      })
      .finally(() => {
        if (!cancelled) setOverviewLoading(false);
      });
    return () => { cancelled = true; };
  }, [apiUrl, authFetch, user]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const selectedRange = chartRanges.find(range => range.label === chartRange)?.key ?? 'weekly';
    const loadSalesHistory = async () => {
      try {
        const response = await authFetch(`${apiUrl}/dashboard/sales-history?range=${selectedRange}`);
        if (!response.ok) throw new Error('Não foi possível carregar o histórico de vendas.');
        const result = await response.json() as SalesHistoryData;
        if (!cancelled) setSalesHistory(result);
      } catch (error: unknown) {
        if (!cancelled) setOverviewError(error instanceof Error ? error.message : 'Erro ao carregar o gráfico.');
      } finally {
        if (!cancelled) setSalesHistoryLoading(false);
      }
    };
    void loadSalesHistory();
    return () => { cancelled = true; };
  }, [apiUrl, authFetch, chartRange, user]);

  const vehicleAmount = Number(vehicleValue) || 0;
  const downPayment = vehicleAmount * ((Number(downPaymentPercent) || 0) / 100);
  const principal = Math.max(0, vehicleAmount - downPayment);
  const monthlyRate = 0.0129;
  const months = Number(term) || 48;
  const installment = principal === 0
    ? 0
    : principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months));

  const stock = overviewData?.stock;
  const sales = overviewData?.sales;
  const leadsSummary = overviewData?.leads;
  const currentChartBuckets = salesHistory?.current ?? [];
  const previousChartBuckets = salesHistory?.previous ?? [];
  const maxChartRevenue = Math.max(
    1,
    ...currentChartBuckets.map(bucket => bucket.revenue),
    ...previousChartBuckets.map(bucket => bucket.revenue)
  );
  const currentChartPath = createChartPath(currentChartBuckets, maxChartRevenue);
  const previousChartPath = createChartPath(previousChartBuckets, maxChartRevenue);
  const currentChartArea = currentChartPath ? `${currentChartPath} L 680,200 L 20,200 Z` : '';
  const chartAxisValues = [maxChartRevenue, maxChartRevenue * 0.66, maxChartRevenue * 0.33, 0];
  const summaryStats = [
    { label: 'Total em estoque', value: overviewLoading ? '—' : String(stock?.total ?? 0), suffix: 'veículos', detail: stock ? `${stock.available} prontos · ${stock.preparing} em preparação${stock.reserved ? ` · ${stock.reserved} reservados` : ''}` : 'Não foi possível carregar o estoque', icon: CarFront, color: 'text-[#b70011]', tone: 'bg-[#fff0ef]' },
    { label: 'Vendas do mês', value: overviewLoading ? '—' : String(sales?.count ?? 0), suffix: 'unidades', detail: formatChange(sales?.countChangePercent ?? null), icon: TrendingUp, color: 'text-emerald-700', tone: 'bg-emerald-50' },
    { label: 'Leads & propostas', value: overviewLoading ? '—' : String(leadsSummary?.activeCount ?? 0), suffix: 'ativos', detail: `${leadsSummary?.requiresActionCount ?? 0} requerem ação rápida`, icon: MessageSquareText, color: 'text-[#9b1741]', tone: 'bg-[#fff0f4]' },
    { label: 'Ticket médio', value: sales?.averageTicket === null || sales?.averageTicket === undefined ? '—' : formatCurrency(sales.averageTicket / 100), suffix: '', detail: sales?.averageTicket === null || sales?.averageTicket === undefined ? 'Sem vendas registradas neste mês' : `${formatChange(sales.averageTicketChangePercent)} · valor vendido`, icon: CircleDollarSign, color: 'text-[#59637b]', tone: 'bg-[#f0f2f8]' },
  ];

  const handleCreateLead = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingLead(true);
    setOverviewError(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/dashboard/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...leadForm,
          phone: leadForm.phone.trim() || undefined,
          email: leadForm.email.trim() || undefined,
          message: leadForm.message.trim() || undefined,
        }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Não foi possível registrar o lead.');
      }
      setLeadForm({ name: '', phone: '', email: '', message: '' });
      setLeadFormOpen(false);
      await refreshDashboardData();
    } catch (cause: unknown) {
      setOverviewError(cause instanceof Error ? cause.message : 'Erro ao registrar lead.');
    } finally {
      setSavingLead(false);
    }
  };

  const handleLeadContacted = async (lead: DashboardLead) => {
    setOverviewError(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/dashboard/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'CONTACTED', needsAction: false }),
      });
      if (!response.ok) throw new Error('Não foi possível atualizar o lead.');
      await refreshDashboardData();
    } catch (cause: unknown) {
      setOverviewError(cause instanceof Error ? cause.message : 'Erro ao atualizar lead.');
    }
  };

  const openSaleForm = async () => {
    setSaleFormOpen(true);
    setSaleVehiclesLoading(true);
    setOverviewError(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles?page=1&limit=100`);
      if (!response.ok) throw new Error('Não foi possível carregar os veículos para venda.');
      const result = await response.json() as { data: DashboardVehicleOption[] };
      setSaleVehicles(result.data.filter(vehicle => ['AVAILABLE', 'PREPARING', 'RESERVED'].includes(vehicle.status)));
    } catch (cause: unknown) {
      setOverviewError(cause instanceof Error ? cause.message : 'Erro ao carregar veículos.');
    } finally {
      setSaleVehiclesLoading(false);
    }
  };

  const handleRegisterSale = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = parseCurrencyInput(saleAmountInput);
    if (!saleVehicleId || amount === null || amount < 1) {
      setOverviewError('Selecione o veículo e informe o valor final da venda.');
      return;
    }
    setSavingSale(true);
    setOverviewError(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/dashboard/sales`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vehicleId: saleVehicleId, amount }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Não foi possível registrar a venda.');
      }
      setSaleFormOpen(false);
      setSaleVehicleId('');
      setSaleAmountInput('');
      await refreshDashboardData();
    } catch (cause: unknown) {
      setOverviewError(cause instanceof Error ? cause.message : 'Erro ao registrar venda.');
    } finally {
      setSavingSale(false);
    }
  };

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (search.trim()) router.push(`/veiculos?search=${encodeURIComponent(search.trim())}`);
    else router.push('/veiculos');
  };

  return (
    <div className="mx-auto w-full max-w-[1680px] space-y-7 pb-10">
      <section className="flex flex-col justify-between gap-5 py-2 xl:flex-row xl:items-center">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#b70011]/10 px-3 py-1 font-semibold uppercase tracking-wide text-[#b70011]">
              <span className="size-1.5 rounded-full bg-[#b70011]" /> {activeMerchant?.name ?? 'Revenda'} · Workspace
            </span>
            <span className="text-[#647080]">Sincronizado em tempo real</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#191c1e] sm:text-3xl [font-family:'Space_Grotesk',sans-serif]">
            Painel de Controle <span className="font-normal text-[#59637b]">— Bem-vindo, {user?.name?.split(' ')[0] ?? 'Administrador'}!</span>
          </h1>
          <p className="mt-1 text-sm text-[#59637b]">Estoque, campanhas e negociações em um só lugar.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={submitSearch} className="relative min-w-[220px] flex-1 sm:min-w-[300px] xl:flex-none">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#687386]" />
            <input
              aria-label="Buscar no estoque"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar veículos ou campanhas..."
              className="h-11 w-full rounded-xl border border-transparent bg-[#eef1f4] pl-10 pr-4 text-sm text-[#191c1e] outline-none transition focus:border-[#dc2626]/30 focus:bg-white focus:ring-2 focus:ring-[#dc2626]/10"
            />
          </form>
          <label className="sr-only" htmlFor="dashboard-period">Período</label>
          <select
            id="dashboard-period"
            value={overviewPeriod}
            onChange={(event) => setOverviewPeriod(event.target.value)}
            className="h-11 rounded-xl border border-[#e0e3e5] bg-white px-3 text-sm font-medium text-[#343a46] outline-none focus:ring-2 focus:ring-[#dc2626]/15"
          >
            <option>Últimos 30 dias</option>
            <option>Últimos 7 dias</option>
            <option>Este trimestre</option>
          </select>
          <Button type="button" variant="secondary" onClick={() => void openSaleForm()} className="h-11 gap-2 border border-[#e0e3e5] bg-white text-sm font-semibold text-[#343a46] hover:bg-[#f2f4f6]">
            <CircleDollarSign className="size-4 text-[#b70011]" /> Registrar venda
          </Button>
          <Link href="/veiculos/new" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#b70011] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#93000b]">
            <Plus className="size-4" /> Novo veículo
          </Link>
        </div>
      </section>

      {overviewError && <div role="alert" className="rounded-lg border border-[#f0b8b5] bg-[#fff4f3] p-3 text-sm text-[#93000b]">{overviewError}</div>}

      <section aria-label="Indicadores da operação" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryStats.map(({ label, value, suffix, detail, icon: Icon, color, tone }) => (
          <article key={label} className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">{label}</span>
              <span className={`grid size-9 place-items-center rounded-lg ${tone} ${color}`}><Icon className="size-[18px]" /></span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">{value}</span>
              {suffix && <span className="text-xs font-medium text-[#667085]">{suffix}</span>}
            </div>
            <p className={`mt-3 text-xs font-medium ${color}`}>{detail}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="shortcuts-title">
        <div className="mb-4">
          <h2 id="shortcuts-title" className="flex items-center gap-2 text-lg font-semibold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
            <span className="grid size-7 place-items-center rounded-md bg-[#b70011]/10 text-[#b70011]"><SlidersHorizontal className="size-4" /></span>
            Atalhos do Workspace
          </h2>
          <p className="mt-1 text-sm text-[#667085]">Acesse os módulos principais da operação.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {quickLinks.map(({ eyebrow, title, description, metric, href, icon: Icon }) => (
            <Link key={title} href={href} className="group rounded-xl border border-[#e0e3e5] border-t-2 border-t-[#b70011] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#b70011]">{eyebrow}</span>
                  <h3 className="mt-1 text-lg font-semibold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">{title}</h3>
                </div>
                <span className="grid size-10 place-items-center rounded-xl bg-[#fff0ef] text-[#b70011] transition group-hover:scale-105"><Icon className="size-5" /></span>
              </div>
              <p className="min-h-10 text-sm leading-5 text-[#667085]">{description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-[#e8ebef] pt-3 text-xs">
                <span className="font-medium text-[#59637b]">{title === 'Veículos'
                  ? (overviewLoading ? 'Carregando estoque...' : `${overviewData?.stock.total ?? 0} veículos no estoque`)
                  : title === 'Campanhas'
                    ? (overviewLoading ? 'Carregando campanhas...' : `${overviewData?.campaigns.activeCount ?? 0} campanhas no ar`)
                    : metric}</span>
                <ArrowRight className="size-4 text-[#b70011] transition group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <div className="space-y-7 lg:col-span-8">
          <section id="sales" aria-labelledby="sales-chart-title" className="scroll-mt-24 rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <h2 id="sales-chart-title" className="text-lg font-semibold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">Faturamento e volume de vendas</h2>
                <p className="mt-1 text-sm text-[#667085]">Vendas registradas no período atual e no período anterior.</p>
              </div>
              <div className="inline-flex w-fit rounded-lg bg-[#f1f3f5] p-1" role="group" aria-label="Período do gráfico">
                {chartRanges.map(({ label }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setChartRange(label)}
                    aria-pressed={chartRange === label}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${chartRange === label ? 'bg-white text-[#b70011] shadow-sm' : 'text-[#667085] hover:text-[#191c1e]'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative h-56 w-full overflow-hidden">
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between text-right text-[10px] text-[#8a93a2]">
                {chartAxisValues.map((value, index) => (
                  <div key={index} className="flex h-1/4 items-start justify-end border-b border-dashed border-[#e4e7eb] pr-1">{formatCurrency(value / 100)}</div>
                ))}
              </div>
              <svg className="absolute inset-0 size-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 700 220" role="img" aria-label={`Faturamento real: ${chartRange}`}>
                <defs>
                  <linearGradient id="salesFill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#dc2626" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {currentChartArea && <path d={currentChartArea} fill="url(#salesFill)" />}
                {previousChartPath && <path d={previousChartPath} fill="none" stroke="#aab4c4" strokeDasharray="5 6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />}
                {currentChartPath && <path d={currentChartPath} fill="none" stroke="#b70011" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />}
                {!salesHistoryLoading && currentChartBuckets.every(bucket => bucket.salesCount === 0) && <text x="350" y="112" fill="#667085" fontSize="12" textAnchor="middle">Sem vendas registradas neste período</text>}
              </svg>
            </div>
            {!!currentChartBuckets.length && <div className="grid gap-1 text-center text-[9px] text-[#667085]" style={{ gridTemplateColumns: `repeat(${currentChartBuckets.length}, minmax(0, 1fr))` }}>{currentChartBuckets.map((bucket, index) => <span key={`${bucket.label}-${index}`} className="truncate">{bucket.label}</span>)}</div>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0f2] pt-4 text-xs text-[#667085]">
              <div className="flex flex-wrap gap-4">
                <span className="inline-flex items-center gap-2"><span className="h-0.5 w-4 bg-[#b70011]" /> Ciclo atual</span>
                <span className="inline-flex items-center gap-2"><span className="h-0.5 w-4 border-t-2 border-dashed border-[#bec6e0]" /> Ciclo anterior</span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 font-semibold text-[#191c1e]"><span>Vendas: <strong>{salesHistory?.currentSalesCount ?? 0}</strong></span><span>Receita: <strong className="text-[#b70011]">{formatCurrency((salesHistory?.currentRevenue ?? 0) / 100)}</strong></span><span>Período anterior: <strong>{formatCurrency((salesHistory?.previousRevenue ?? 0) / 100)}</strong></span></div>
            </div>
          </section>

          <section aria-labelledby="featured-title">
            <div className="mb-4 flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
              <div>
                <h2 id="featured-title" className="flex items-center gap-2 text-lg font-semibold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
                  <TrendingUp className="size-5 text-[#b70011]" /> Mais visualizados & destaques da semana
                </h2>
                <p className="mt-1 text-sm text-[#667085]">Ordenados pelas visualizações públicas registradas.</p>
              </div>
              <Link href="/veiculos" className="inline-flex items-center gap-1 text-sm font-semibold text-[#b70011] hover:underline">Ver estoque completo <ArrowRight className="size-4" /></Link>
            </div>
            {featuredVehicleData?.source === 'RANDOM' && <p className="mb-3 inline-flex rounded-full bg-[#f2f4f6] px-2.5 py-1 text-[10px] font-semibold text-[#667085]">Ainda sem visualizações; seleção aleatória do estoque</p>}
            <div className="grid gap-4 md:grid-cols-3">
              {featuredVehicleData?.vehicles.map(vehicle => (
                <Link key={vehicle.id} href={`/veiculos/${vehicle.id}`} className="group overflow-hidden rounded-xl border border-[#e0e3e5] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition hover:-translate-y-0.5 hover:shadow-md">
                  <div
                    role="img"
                    aria-label={`${vehicle.brand} ${vehicle.model}`}
                    className={`relative h-40 bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.02] ${vehicle.imageUrl ? '' : 'bg-gradient-to-br from-[#e9edf1] to-[#d2d8df]'}`}
                    style={vehicle.imageUrl ? { backgroundImage: `url("${vehicle.imageUrl}")` } : undefined}
                  >
                    {!vehicle.imageUrl && <CarFront className="absolute left-1/2 top-1/2 size-10 -translate-x-1/2 -translate-y-1/2 text-[#98a2b3]" />}
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold text-[#343a46]">{vehicle.year}/{vehicle.modelYear}</span>
                    <span className={`absolute right-3 top-3 rounded-full px-2 py-1 text-[10px] font-bold ${vehicle.selection === 'VIEWS' ? 'bg-[#b70011] text-white' : 'bg-white/90 text-[#343a46]'}`}>{vehicle.selection === 'VIEWS' ? `${vehicle.viewCount} visualizações` : 'Seleção aleatória'}</span>
                  </div>
                  <div className="p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">{vehicle.brand}</span>
                    <h3 className="truncate text-sm font-semibold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">{vehicle.model} {vehicle.version ?? ''}</h3>
                    <p className="mt-1 truncate text-xs text-[#667085]">{Number(vehicle.mileage).toLocaleString('pt-BR')} km · {vehicle.transmission} · {vehicle.fuelType}</p>
                    <div className="mt-4 flex items-end justify-between border-t border-[#edf0f2] pt-3">
                      <span className="text-[10px] text-[#667085]">Valor anunciado</span>
                      <span className="font-bold tabular-nums text-[#b70011]">{formatCurrency(vehicle.price / 100)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            {!featuredVehicleData?.vehicles.length && <div className="grid min-h-36 place-items-center rounded-xl border border-dashed border-[#cbd1d8] bg-white text-sm text-[#667085]">{overviewLoading ? 'Carregando veículos...' : 'Nenhum veículo disponível no estoque.'}</div>}
          </section>
        </div>

        <div className="space-y-5 lg:col-span-4">
          <section id="proposals" className="scroll-mt-24 rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">Leads &amp; propostas</h2>
              <span className="rounded-full bg-[#fff0ef] px-2.5 py-1 text-xs font-bold text-[#b70011]">{leadsSummary?.activeCount ?? 0} ativos</span>
            </div>
            <div className="mb-4 mt-1 flex items-center justify-between gap-2">
              <p className="text-xs leading-5 text-[#667085]">{leadsSummary?.requiresActionCount ?? 0} requerem ação rápida</p>
            </div>

            {leadFormOpen && <form onSubmit={handleCreateLead} className="mb-4 space-y-2 rounded-lg border border-[#e0e3e5] bg-[#f7f9fb] p-3">
              <input aria-label="Nome do lead" required minLength={2} value={leadForm.name} onChange={event => setLeadForm(current => ({ ...current, name: event.target.value }))} placeholder="Nome do cliente" className="h-9 w-full rounded-md border border-[#e0e3e5] bg-white px-3 text-xs outline-none focus:border-[#b70011]" />
              <div className="grid grid-cols-2 gap-2"><input aria-label="Telefone do lead" value={leadForm.phone} onChange={event => setLeadForm(current => ({ ...current, phone: event.target.value }))} placeholder="Telefone" className="h-9 min-w-0 rounded-md border border-[#e0e3e5] bg-white px-3 text-xs outline-none focus:border-[#b70011]" /><input aria-label="Email do lead" type="email" value={leadForm.email} onChange={event => setLeadForm(current => ({ ...current, email: event.target.value }))} placeholder="E-mail" className="h-9 min-w-0 rounded-md border border-[#e0e3e5] bg-white px-3 text-xs outline-none focus:border-[#b70011]" /></div>
              <textarea aria-label="Interesse do lead" value={leadForm.message} onChange={event => setLeadForm(current => ({ ...current, message: event.target.value }))} placeholder="Veículo ou proposta de interesse" rows={2} className="w-full resize-y rounded-md border border-[#e0e3e5] bg-white px-3 py-2 text-xs outline-none focus:border-[#b70011]" />
              <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setLeadFormOpen(false)} className="h-8 px-2 text-xs">Cancelar</Button><Button type="submit" disabled={savingLead} className="h-8 gap-1 bg-[#b70011] px-3 text-xs text-white hover:bg-[#93000b]">{savingLead ? 'Salvando...' : 'Salvar lead'}</Button></div>
            </form>}

            {recentLeads.length ? <div className="space-y-2.5">{recentLeads.map(lead => (
              <article key={lead.id} className="rounded-lg bg-[#f4f6f8] p-3 transition hover:bg-[#eef1f4]">
                <div className="flex items-start justify-between gap-2"><span className="text-xs font-semibold text-[#191c1e]">{lead.name}</span><span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${lead.needsAction ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800'}`}>{lead.needsAction ? 'Ação rápida' : lead.status === 'PROPOSAL' ? 'Proposta' : 'Em contato'}</span></div>
                <p className="mt-1 text-[11px] text-[#59637b]">{lead.vehicle ? `${lead.vehicle.brand} ${lead.vehicle.model} ${lead.vehicle.year}` : lead.message || 'Interesse não informado'}</p>
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#e2e6ea] pt-2 text-[10px] text-[#667085]"><span>{lead.phone || lead.email || 'Sem contato cadastrado'}</span><span className="shrink-0">{new Date(lead.createdAt).toLocaleDateString('pt-BR')}</span></div>
                {lead.needsAction && <button type="button" onClick={() => void handleLeadContacted(lead)} className="mt-2 text-[10px] font-semibold text-[#b70011] hover:underline">Marcar contato realizado</button>}
              </article>
            ))}</div> : <div className="rounded-lg bg-[#f4f6f8] px-4 py-7 text-center"><MessageSquareText className="mx-auto size-6 text-[#98a2b3]" /><p className="mt-2 text-xs text-[#667085]">Nenhum lead ativo registrado.</p></div>}
          </section>

          <section id="finance" className="scroll-mt-24 rounded-xl border border-[#e0e3e5] bg-gradient-to-br from-white to-[#f1f3f6] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-[#b70011] text-white"><WalletCards className="size-4" /></span>
                <h2 className="text-base font-semibold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">Simulador rápido FIPE</h2>
              </div>
              <span className="text-[10px] text-[#667085]">Taxa 1,29% a.m.</span>
            </div>
            <p className="mb-4 mt-3 text-xs text-[#667085]">Estimativa de financiamento para atendimento em loja.</p>
            <div className="mb-4 space-y-2.5">
              <label className="block text-[11px] font-semibold text-[#59637b]">Marca
                <select aria-label="Marca do veículo FIPE" value={fipeBrandCode} onChange={event => void handleFipeBrandChange(event.target.value)} disabled={!fipeBrands.length || fipeLoading} className="mt-1 h-10 w-full rounded-lg border border-transparent bg-[#e9edf1] px-3 text-sm font-medium text-[#191c1e] outline-none focus:border-[#dc2626]/30 focus:ring-2 focus:ring-[#dc2626]/10 disabled:opacity-60">
                  <option value="">{fipeBrands.length ? 'Selecione a marca' : 'Marcas indisponíveis'}</option>
                  {fipeBrands.map(brand => <option key={brand.code} value={brand.code}>{brand.name}</option>)}
                </select>
              </label>
              <label className="block text-[11px] font-semibold text-[#59637b]">Modelo
                <select aria-label="Modelo do veículo FIPE" value={fipeModelCode} onChange={event => void handleFipeModelChange(event.target.value)} disabled={!fipeBrandCode || !fipeModels.length || fipeLoading} className="mt-1 h-10 w-full rounded-lg border border-transparent bg-[#e9edf1] px-3 text-sm font-medium text-[#191c1e] outline-none focus:border-[#dc2626]/30 focus:ring-2 focus:ring-[#dc2626]/10 disabled:opacity-60">
                  <option value="">{fipeModels.length ? 'Selecione o modelo' : 'Selecione uma marca'}</option>
                  {fipeModels.map(model => <option key={model.code} value={model.code}>{model.name}</option>)}
                </select>
              </label>
              <label className="block text-[11px] font-semibold text-[#59637b]">Ano-modelo
                <select aria-label="Ano-modelo FIPE" value={fipeYearCode} onChange={event => void handleFipeYearChange(event.target.value)} disabled={!fipeModelCode || !fipeYears.length || fipeLoading} className="mt-1 h-10 w-full rounded-lg border border-transparent bg-[#e9edf1] px-3 text-sm font-medium text-[#191c1e] outline-none focus:border-[#dc2626]/30 focus:ring-2 focus:ring-[#dc2626]/10 disabled:opacity-60">
                  <option value="">{fipeYears.length ? 'Selecione o ano-modelo' : 'Selecione um modelo'}</option>
                  {fipeYears.map(year => <option key={year.code} value={year.code}>{year.name}</option>)}
                </select>
              </label>
              {fipeLoading && <p role="status" className="text-[11px] text-[#667085]">Consultando Tabela FIPE...</p>}
              {fipeError && <p role="alert" className="text-[11px] text-[#b70011]">{fipeError}</p>}
              {fipePrice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-xs font-semibold text-[#191c1e]">{fipePrice.brand} {fipePrice.model} · {fipePrice.modelYear}</p>
                <p className="mt-1 text-lg font-bold tabular-nums text-emerald-800">{fipePrice.price}</p>
                <p className="mt-1 text-[10px] text-[#59637b]">Referência {fipePrice.referenceMonth} · Código FIPE {fipePrice.codeFipe}</p>
              </div>}
            </div>
            <label htmlFor="finance-price" className="mb-1 block text-[11px] font-semibold text-[#59637b]">Valor do veículo</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#59637b]">R$</span>
              <input id="finance-price" type="number" min="0" step="1000" value={vehicleValue} onChange={(event) => setVehicleValue(event.target.value)} className="h-10 w-full rounded-lg border border-transparent bg-[#e9edf1] pl-9 pr-3 text-sm font-semibold tabular-nums outline-none focus:border-[#dc2626]/30 focus:ring-2 focus:ring-[#dc2626]/10" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="finance-down-payment" className="mb-1 block text-[11px] font-semibold text-[#59637b]">Entrada (%)</label>
                <input id="finance-down-payment" type="number" min="0" max="100" value={downPaymentPercent} onChange={(event) => setDownPaymentPercent(event.target.value)} className="h-10 w-full rounded-lg border border-transparent bg-[#e9edf1] px-3 text-sm font-semibold tabular-nums outline-none focus:border-[#dc2626]/30 focus:ring-2 focus:ring-[#dc2626]/10" />
              </div>
              <div>
                <label htmlFor="finance-term" className="mb-1 block text-[11px] font-semibold text-[#59637b]">Prazo</label>
                <select id="finance-term" value={term} onChange={(event) => setTerm(event.target.value)} className="h-10 w-full rounded-lg border border-transparent bg-[#e9edf1] px-3 text-sm font-semibold outline-none focus:border-[#dc2626]/30 focus:ring-2 focus:ring-[#dc2626]/10">
                  <option value="24">24 parcelas</option><option value="36">36 parcelas</option><option value="48">48 parcelas</option><option value="60">60 parcelas</option>
                </select>
              </div>
            </div>
            <div className="mt-4 flex items-end justify-between rounded-lg bg-[#e9edf1]/80 p-3">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[#667085]">Estimativa da parcela</span>
                <p className="mt-1 text-lg font-bold tabular-nums text-[#b70011]">{formatCurrency(installment)}<span className="text-xs font-medium text-[#667085]"> / mês</span></p>
              </div>
              <HandCoins className="mb-1 size-5 text-[#b70011]" />
            </div>
          </section>
        </div>
      </div>

      {saleFormOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#191c1e]/45 p-4 backdrop-blur-sm" onMouseDown={event => { if (event.target === event.currentTarget && !savingSale) setSaleFormOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="sale-dialog-title" className="w-full max-w-lg rounded-xl border border-[#e0e3e5] bg-white shadow-2xl">
          <header className="flex items-center justify-between border-b border-[#e6e8ea] bg-[#f7f9fb] p-5"><div><h2 id="sale-dialog-title" className="[font-family:'Space_Grotesk',sans-serif] text-lg font-semibold text-[#191c1e]">Registrar venda</h2><p className="mt-1 text-xs text-[#667085]">A venda será registrada no mês atual e o veículo mudará para vendido.</p></div><button type="button" onClick={() => setSaleFormOpen(false)} aria-label="Fechar" className="grid size-9 place-items-center rounded-lg text-[#667085] hover:bg-[#eceef0]"><span aria-hidden="true">×</span></button></header>
          <form onSubmit={handleRegisterSale} className="space-y-4 p-5">
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-[#343a46]">Veículo vendido</span><select required disabled={saleVehiclesLoading} value={saleVehicleId} onChange={event => { const id = event.target.value; setSaleVehicleId(id); const selected = saleVehicles.find(vehicle => vehicle.id === id); setSaleAmountInput(selected ? (selected.price / 100).toFixed(2).replace('.', ',') : ''); }} className="h-11 w-full rounded-lg border border-[#e0e3e5] bg-white px-3 text-sm text-[#191c1e] outline-none focus:border-[#b70011]"> <option value="">{saleVehiclesLoading ? 'Carregando estoque...' : 'Selecione um veículo'}</option>{saleVehicles.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.brand} {vehicle.model} {vehicle.year} · {formatCurrency(vehicle.price / 100)}</option>)}</select></label>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-[#343a46]">Valor final da venda (R$)</span><input required inputMode="decimal" value={saleAmountInput} onChange={event => setSaleAmountInput(event.target.value.replace(/[^\d.,]/g, ''))} placeholder="0,00" className="h-11 w-full rounded-lg border border-[#e0e3e5] px-3 text-sm tabular-nums outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /></label>
            {!saleVehiclesLoading && saleVehicles.length === 0 && <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-900">Não há veículos disponíveis para registrar uma venda.</p>}
            <footer className="flex justify-end gap-2 border-t border-[#eef0f2] pt-4"><Button type="button" variant="secondary" disabled={savingSale} onClick={() => setSaleFormOpen(false)} className="border border-[#e0e3e5] bg-white text-[#343a46]">Cancelar</Button><Button type="submit" disabled={savingSale || saleVehiclesLoading || saleVehicles.length === 0} className="gap-2 bg-[#b70011] text-white hover:bg-[#93000b]">{savingSale ? 'Salvando...' : 'Confirmar venda'}</Button></footer>
          </form>
        </section>
      </div>}

    </div>
  );
}