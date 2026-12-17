'use client';

import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '@/lib/authContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import LeadDrawer from '@/components/leads/LeadDrawer';
import LeadKanbanBoard from '@/components/leads/LeadKanbanBoard';
import LeadMoveDialog from '@/components/leads/LeadMoveDialog';
import {
  CLOSED_STATUSES,
  LEAD_STAGES,
  formatCurrency,
  formatDate,
  getStageLabel,
  getStage,
  stageNeedsDetails,
} from '@/lib/leads';
import type { Lead, LeadStatus, MoveExtras } from '@/lib/leads';
import { maskEmail, maskPhone } from '@/lib/leads';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Building2,
  Check,
  ChevronDown,
  Clock3,
  FilterX,
  LoaderCircle,
  MessageSquareText,
  Plus,
  Search,
  Send,
  UserRound,
  UsersRound,
} from 'lucide-react';

interface PropertyOption {
  id: string;
  title: string;
  propertyType: string;
  transactionType: string;
  price: number;
  status: string;
  neighborhood: string | null;
  city: string | null;
}

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const statusOptions = LEAD_STAGES;

interface LeadBoardResponse {
  columns: Array<{ leads: Lead[] }>;
}

const flattenBoard = (board: LeadBoardResponse) => board.columns.flatMap(column => column.leads);

function getStatusLabel(status: LeadStatus) {
  return getStageLabel(status);
}

// Applies a move locally: removes the lead and re-inserts it at `index` among the target column's cards.
function reorderLeads(list: Lead[], id: string, status: LeadStatus, index: number, extras: MoveExtras): Lead[] {
  const moving = list.find(item => item.id === id);
  if (!moving) return list;
  const updated: Lead = {
    ...moving,
    status,
    needsAction: CLOSED_STATUSES.includes(status) ? false : status === 'NEW' ? true : moving.needsAction,
    ...(extras.visitAt ? { visitAt: extras.visitAt } : {}),
    ...(extras.proposalAmount !== undefined ? { proposalAmount: extras.proposalAmount } : {}),
    ...(status === 'LOST' ? { lostReason: extras.lostReason } : {}),
  };
  const rest = list.filter(item => item.id !== id);
  const column = rest.filter(item => item.status === status);
  const before = column[index];
  if (!before) {
    const last = column[column.length - 1];
    const at = last ? rest.indexOf(last) + 1 : rest.length;
    return [...rest.slice(0, at), updated, ...rest.slice(at)];
  }
  const at = rest.indexOf(before);
  return [...rest.slice(0, at), updated, ...rest.slice(at)];
}

export default function PropostasPage() {
  const { user, fetch: authFetch } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [propertyError, setPropertyError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | ''>('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('');
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [pendingMove, setPendingMove] = useState<{ lead: Lead; status: LeadStatus; index: number } | null>(null);
  const [openLeadId, setOpenLeadId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ name: '', phone: '', email: '', propertyId: '', message: '' });
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const pageSize = 8;

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const loadData = async () => {
      try {
        const [leadsResponse, propertiesResponse] = await Promise.all([
          authFetch(`${API_URL}/leads/board`),
          authFetch(`${API_URL}/properties?page=1&limit=100`),
        ]);

        if (!leadsResponse.ok) throw new Error('Não foi possível carregar os leads.');
        const leadData = flattenBoard(await leadsResponse.json() as LeadBoardResponse);
        if (!cancelled) setLeads(leadData);

        if (propertiesResponse.ok) {
          const propertyData = await propertiesResponse.json() as { data: PropertyOption[] };
          if (!cancelled) {
            setProperties(propertyData.data.filter(property =>
              ['AVAILABLE', 'RESERVED'].includes(property.status)
            ));
            setPropertyError(null);
          }
        } else if (!cancelled) {
          setPropertyError('A carteira de imóveis não pôde ser carregada. Ainda é possível cadastrar um lead sem imóvel vinculado.');
        }
      } catch (cause: unknown) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erro ao carregar propostas e leads.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadData();
    return () => { cancelled = true; };
  }, [authFetch, user]);

  const activeLeads = useMemo(
    () => leads.filter(lead => lead.status !== 'WON' && lead.status !== 'LOST'),
    [leads]
  );
  const proposalLeads = useMemo(
    () => leads.filter(lead => lead.status === 'PROPOSAL_SENT'),
    [leads]
  );
  const actionLeads = useMemo(
    () => activeLeads.filter(lead => lead.needsAction),
    [activeLeads]
  );
  const wonLeads = useMemo(
    () => leads.filter(lead => lead.status === 'WON'),
    [leads]
  );

  const availableSources = useMemo(
    () => Array.from(new Set(leads.map(lead => lead.source).filter((source): source is string => Boolean(source)))),
    [leads]
  );

  const filteredLeads = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR');
    return leads.filter(lead => {
      const propertyName = lead.property?.title ?? '';
      const vehicleName = lead.vehicle ? `${lead.vehicle.brand} ${lead.vehicle.model}` : '';
      const matchesSearch = !normalizedSearch ||
        `${lead.name} ${lead.email ?? ''} ${lead.phone ?? ''} ${propertyName} ${vehicleName} ${lead.id}`
          .toLocaleLowerCase('pt-BR')
          .includes(normalizedSearch);
      const matchesStatus = !statusFilter || lead.status === statusFilter;
      const matchesSource = !sourceFilter || lead.source === sourceFilter;
      const matchesProperty = !propertyFilter || lead.propertyId === propertyFilter;
      return matchesSearch && matchesStatus && matchesSource && matchesProperty;
    });
  }, [leads, search, sourceFilter, statusFilter, propertyFilter]);
  const hasActiveFilters = Boolean(search.trim() || sourceFilter || propertyFilter || statusFilter);

  const pageCount = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageLeads = filteredLeads.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const firstItem = filteredLeads.length ? (currentPage - 1) * pageSize + 1 : 0;
  const lastItem = Math.min(currentPage * pageSize, filteredLeads.length);

  const refreshLeads = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const response = await authFetch(`${API_URL}/leads/board`);
      if (!response.ok) throw new Error('Não foi possível atualizar os leads.');
      setLeads(flattenBoard(await response.json() as LeadBoardResponse));
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Erro ao atualizar os leads.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreateLead = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setFormMessage(null);
    try {
      const response = await authFetch(`${API_URL}/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim() || undefined,
          email: form.email.trim().toLowerCase() || undefined,
          propertyId: form.propertyId || undefined,
          message: form.message.trim() || undefined,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(result.message) ? result.message.join('; ') : result.message;
        throw new Error(message || 'Não foi possível registrar o lead.');
      }
      setLeads(current => [result as Lead, ...current.filter(lead => lead.id !== result.id)]);
      setForm({ name: '', phone: '', email: '', propertyId: '', message: '' });
      setPage(1);
      setFormMessage('Lead registrado e adicionado à fila de atendimento.');
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Erro ao registrar lead.');
    } finally {
      setSubmitting(false);
    }
  };

  const performMove = async (lead: Lead, status: LeadStatus, index: number, extras: MoveExtras = {}) => {
    const snapshot = leads;
    setUpdatingLeadId(lead.id);
    setError(null);
    setLeads(current => reorderLeads(current, lead.id, status, index, extras));
    try {
      const response = await authFetch(`${API_URL}/leads/${lead.id}/move`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, position: index, ...extras }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(result.message) ? result.message.join('; ') : result.message;
        throw new Error(message || 'Não foi possível mover o lead.');
      }
      setLeads(current => current.map(item => item.id === lead.id ? { ...item, ...(result as Lead) } : item));
    } catch (cause: unknown) {
      setLeads(snapshot);
      setError(cause instanceof Error ? cause.message : 'Erro ao mover o lead.');
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const requestMove = (lead: Lead, status: LeadStatus, index = 0) => {
    // With filters on, the visible column is a subset, so its indexes don't map to the real order.
    const safeIndex = hasActiveFilters ? 0 : index;
    if (lead.status === status) {
      if (view === 'kanban') void performMove(lead, status, safeIndex);
      return;
    }
    if (stageNeedsDetails(lead, status)) {
      setPendingMove({ lead, status, index: safeIndex });
      return;
    }
    void performMove(lead, status, safeIndex);
  };

  const handleActionToggle = async (lead: Lead) => {
    setUpdatingLeadId(lead.id);
    setError(null);
    try {
      const response = await authFetch(`${API_URL}/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ needsAction: !lead.needsAction }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Não foi possível atualizar a tarefa.');
      setLeads(current => current.map(item => item.id === lead.id ? result as Lead : item));
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Erro ao atualizar a tarefa.');
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const handleExport = () => {
    const headers = ['ID', 'Cliente', 'Telefone', 'E-mail', 'Imóvel', 'Status', 'Ação pendente', 'Criado em'];
    const rows = filteredLeads.map(lead => [
      lead.id,
      lead.name,
      lead.phone ?? '',
      lead.email ?? '',
      lead.property?.title ?? (lead.vehicle ? `${lead.vehicle.brand} ${lead.vehicle.model} ${lead.vehicle.year}` : ''),
      getStatusLabel(lead.status),
      lead.needsAction ? 'Sim' : 'Não',
      formatDate(lead.createdAt),
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map(row =>
      row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(';')
    ).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `leads-imobweb-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setSourceFilter('');
    setPropertyFilter('');
    setPage(1);
  };

  const stats = [
    {
      label: 'Leads na carteira',
      value: loading ? '—' : leads.length,
      detail: 'Registros recentes carregados',
      icon: UsersRound,
      accent: 'text-[#b70011]',
      iconBg: 'bg-[#fff0ef]',
    },
    {
      label: 'Em andamento',
      value: loading ? '—' : activeLeads.length,
      detail: 'Aguardando próxima etapa',
      icon: MessageSquareText,
      accent: 'text-[#51596f]',
      iconBg: 'bg-[#eef1f7]',
    },
    {
      label: 'Em proposta',
      value: loading ? '—' : proposalLeads.length,
      detail: 'Etapa proposta comercial',
      icon: Send,
      accent: 'text-violet-700',
      iconBg: 'bg-violet-50',
    },
    {
      label: 'Precisam de ação',
      value: loading ? '—' : actionLeads.length,
      detail: 'Pendências abertas',
      icon: Clock3,
      accent: 'text-rose-700',
      iconBg: 'bg-rose-50',
    },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 pb-8">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#667085]">
              <span>Workspace</span>
              <span className="text-[#c5cbd3]">•</span>
              <span className="text-[#b70011]">Propostas &amp; Leads</span>
            </nav>
            <h1 className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e] sm:text-3xl">
              Propostas &amp; Leads
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#667085]">
              Gerencie interessados, imóveis e etapas de atendimento da sua imobiliária.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              disabled={!filteredLeads.length}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#e0e3e5] bg-white px-3.5 text-xs font-semibold text-[#343a46] shadow-sm transition hover:bg-[#f2f4f6] disabled:opacity-50"
            >
              <ArrowDownToLine className="size-4" /> Exportar
            </button>
            <button
              type="button"
              onClick={() => document.getElementById('new-lead-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#dc2626] px-4 text-xs font-bold text-white shadow-[0_4px_14px_rgba(220,38,38,0.24)] transition hover:bg-[#b70011]"
            >
              <Plus className="size-4" /> Novo lead
            </button>
          </div>
        </header>

        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span className="flex min-w-0 items-center gap-2"><AlertCircle className="size-4 shrink-0" />{error}</span>
            <button type="button" onClick={() => void refreshLeads()} className="shrink-0 text-xs font-bold underline">Tentar novamente</button>
          </div>
        )}

        <section aria-label="Indicadores de leads" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, detail, icon: Icon, accent, iconBg }) => (
            <article key={label} className="relative flex min-h-28 flex-col justify-between overflow-hidden rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">{label}</span>
                <span className={`grid size-8 place-items-center rounded-lg ${iconBg} ${accent}`}><Icon className="size-4" /></span>
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <span className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold tabular-nums text-[#191c1e]">{value}</span>
                <span className="text-right text-[10px] text-[#667085]">{detail}</span>
              </div>
            </article>
          ))}
        </section>

        <section className="overflow-hidden rounded-xl border border-[#e0e3e5] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
          <div className="flex flex-col gap-3 border-b border-[#e6e8ea] bg-[#f7f9fb] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-lg bg-[#ffdad6] text-[#b70011]"><MessageSquareText className="size-4" /></span>
              <div>
                <h2 className="[font-family:'Space_Grotesk',sans-serif] text-base font-bold text-[#191c1e]">Cadastrar novo lead</h2>
                <p className="text-xs text-[#667085]">Registre o contato e vincule o imóvel de interesse.</p>
              </div>
            </div>
            <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-semibold text-[#667085] ring-1 ring-[#e0e3e5]">Entrada → qualificação → proposta</span>
          </div>
          <form id="new-lead-form" onSubmit={handleCreateLead} className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-[1.15fr_1fr_1fr_1.25fr_auto] xl:items-end">
            <label className="grid gap-1.5 text-[11px] font-semibold text-[#343a46]">
              Nome do cliente <span className="text-[#b70011]">*</span>
              <span className="relative">
                <UserRound className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7a8492]" />
                <input required minLength={2} value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} placeholder="Nome e sobrenome" className="h-10 w-full rounded-lg border border-[#e0e3e5] bg-white pl-9 pr-3 text-xs font-normal text-[#191c1e] outline-none transition focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/10" />
              </span>
            </label>
            <label className="grid gap-1.5 text-[11px] font-semibold text-[#343a46]">
              Telefone
              <input value={form.phone} onChange={event => setForm(current => ({ ...current, phone: maskPhone(event.target.value) }))} inputMode="tel" maxLength={14} placeholder="(11)99999-9999" className="h-10 w-full rounded-lg border border-[#e0e3e5] bg-white px-3 text-xs font-normal text-[#191c1e] outline-none transition focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/10" />
            </label>
            <label className="grid gap-1.5 text-[11px] font-semibold text-[#343a46]">
              E-mail
              <input type="email" value={form.email} onChange={event => setForm(current => ({ ...current, email: maskEmail(event.target.value) }))} maxLength={254} autoComplete="email" placeholder="cliente@email.com" className="h-10 w-full rounded-lg border border-[#e0e3e5] bg-white px-3 text-xs font-normal text-[#191c1e] outline-none transition focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/10" />
            </label>
            <label className="grid gap-1.5 text-[11px] font-semibold text-[#343a46]">
              Imóvel de interesse
              <span className="relative">
                <Building2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7a8492]" />
                <select value={form.propertyId} onChange={event => setForm(current => ({ ...current, propertyId: event.target.value }))} className="h-10 w-full appearance-none rounded-lg border border-[#e0e3e5] bg-white pl-9 pr-8 text-xs font-normal text-[#191c1e] outline-none transition focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/10">
                  <option value="">Sem imóvel vinculado</option>
                  {properties.map(property => <option key={property.id} value={property.id}>{property.title} · {formatCurrency(property.price)}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-[#7a8492]" />
              </span>
            </label>
            <button type="submit" disabled={submitting} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#191c1e] px-4 text-xs font-bold text-white transition hover:bg-[#343a46] disabled:opacity-60">
              {submitting ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
              {submitting ? 'Registrando...' : 'Registrar lead'}
            </button>
            <label className="grid gap-1.5 text-[11px] font-semibold text-[#343a46] md:col-span-2 xl:col-span-4">
              Interesse ou observações
              <textarea rows={2} value={form.message} onChange={event => setForm(current => ({ ...current, message: event.target.value }))} placeholder="Descreva a necessidade ou o próximo passo combinado..." className="w-full resize-y rounded-lg border border-[#e0e3e5] bg-white px-3 py-2 text-xs font-normal text-[#191c1e] outline-none transition focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/10" />
            </label>
            {propertyError && <p className="text-[11px] text-amber-800 md:col-span-2 xl:col-span-5">{propertyError}</p>}
            {formMessage && <p role="status" className="text-[11px] font-semibold text-emerald-700 md:col-span-2 xl:col-span-5">{formMessage}</p>}
          </form>
        </section>

        <section className="overflow-hidden rounded-xl border border-[#e0e3e5] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
          <div className="flex flex-col gap-4 border-b border-[#e6e8ea] p-5 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="[font-family:'Space_Grotesk',sans-serif] text-base font-bold text-[#191c1e]">Leads cadastrados</h2>
                <span className="rounded-full bg-[#f2f4f6] px-2.5 py-1 text-[10px] font-bold text-[#59637b]">{filteredLeads.length} registros</span>
              </div>
              <p className="mt-1 text-xs text-[#667085]">Consulte o histórico, acompanhe etapas e sinalize os próximos contatos.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative min-w-[220px] flex-1 sm:flex-initial">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7a8492]" />
                <input value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} placeholder="Buscar cliente, contato ou imóvel" aria-label="Buscar leads" className="h-9 w-full rounded-lg border border-transparent bg-[#f2f4f6] pl-9 pr-3 text-xs text-[#191c1e] outline-none transition focus:border-[#dc2626]/30 focus:ring-2 focus:ring-[#dc2626]/10" />
              </label>
              <label className={`relative ${view === 'kanban' ? 'hidden' : ''}`}>
                <select aria-label="Filtrar por etapa" value={statusFilter} onChange={event => { setStatusFilter(event.target.value as LeadStatus | ''); setPage(1); }} className="h-9 appearance-none rounded-lg bg-[#f2f4f6] py-0 pl-3 pr-8 text-xs font-semibold text-[#343a46] outline-none">
                  <option value="">Etapa: Todas</option>
                  {statusOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#667085]" />
              </label>
              <label className="relative">
                <select aria-label="Filtrar por origem" value={sourceFilter} onChange={event => { setSourceFilter(event.target.value); setPage(1); }} className="h-9 max-w-36 appearance-none rounded-lg bg-[#f2f4f6] py-0 pl-3 pr-8 text-xs font-semibold text-[#343a46] outline-none">
                  <option value="">Origem: Todas</option>
                  {availableSources.map(source => <option key={source} value={source}>{source}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#667085]" />
              </label>
              <label className="relative">
                <select aria-label="Filtrar por imóvel" value={propertyFilter} onChange={event => { setPropertyFilter(event.target.value); setPage(1); }} className="h-9 max-w-48 appearance-none rounded-lg bg-[#f2f4f6] py-0 pl-3 pr-8 text-xs font-semibold text-[#343a46] outline-none">
                  <option value="">Imóvel: Todos</option>
                  {properties.map(property => <option key={property.id} value={property.id}>{property.title}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#667085]" />
              </label>
              <button type="button" onClick={clearFilters} title="Limpar filtros" aria-label="Limpar filtros" className="grid size-9 place-items-center rounded-lg bg-[#f2f4f6] text-[#59637b] transition hover:bg-[#e6e8ea]"><FilterX className="size-4" /></button>
              <div role="group" aria-label="Modo de visualização" className="flex rounded-lg bg-[#f2f4f6] p-0.5 text-xs font-semibold">
                {(['kanban', 'list'] as const).map(mode => (
                  <button key={mode} type="button" aria-pressed={view === mode} onClick={() => setView(mode)} className={`h-8 rounded-md px-3 transition ${view === mode ? 'bg-white text-[#191c1e] shadow-sm' : 'text-[#667085]'}`}>
                    {mode === 'kanban' ? 'Kanban' : 'Lista'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-[#667085]"><LoaderCircle className="size-5 animate-spin text-[#b70011]" /> Carregando leads...</div>
          ) : view === 'kanban' ? (
            <LeadKanbanBoard
              leads={filteredLeads}
              busyLeadId={updatingLeadId}
              onMove={requestMove}
              onOpen={lead => setOpenLeadId(lead.id)}
            />
          ) : (
            <>
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[920px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#e0e3e5] bg-[#f7f9fb] text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                      <th className="px-4 py-3 font-semibold">Lead</th>
                      <th className="px-4 py-3 font-semibold">Cliente / contato</th>
                      <th className="px-4 py-3 font-semibold">Imóvel de interesse</th>
                      <th className="px-4 py-3 font-semibold">Etapa</th>
                      <th className="px-4 py-3 font-semibold">Próxima ação</th>
                      <th className="px-4 py-3 font-semibold">Entrada</th>
                      <th className="px-4 py-3 text-right font-semibold">Acompanhar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef0f2]">
                    {pageLeads.map(lead => (
                      <tr key={lead.id} className="align-top transition hover:bg-[#fafbfc]">
                        <td className="px-4 py-4">
                          <span className="font-mono text-[10px] font-bold text-[#b70011]">#{lead.id.slice(0, 8).toUpperCase()}</span>
                        </td>
                        <td className="max-w-56 px-4 py-4">
                          <p className="truncate text-xs font-bold text-[#191c1e]">{lead.name}</p>
                          <p className="mt-1 truncate text-[10px] text-[#667085]">{lead.phone || lead.email || 'Sem contato informado'}</p>
                          {lead.phone && lead.email && <p className="mt-0.5 truncate text-[10px] text-[#98a2b3]">{lead.email}</p>}
                        </td>
                        <td className="px-4 py-4">
                          {lead.property ? (
                            <>
                              <p className="text-xs font-semibold text-[#343a46]">{lead.property.title}</p>
                              <p className="mt-1 text-[10px] text-[#667085]">Preço do imóvel: <span className="font-semibold text-[#191c1e]">{formatCurrency(lead.property.price)}</span></p>
                              {(lead.property.neighborhood || lead.property.city) && <p className="mt-1 text-[10px] text-[#667085]">{[lead.property.neighborhood, lead.property.city].filter(Boolean).join(', ')}</p>}
                            </>
                          ) : lead.vehicle ? (
                            <>
                              <p className="text-xs font-semibold text-[#343a46]">{lead.vehicle.brand} {lead.vehicle.model} {lead.vehicle.year}</p>
                              <p className="mt-1 text-[10px] text-[#667085]">Preço do veículo: <span className="font-semibold text-[#191c1e]">{formatCurrency(lead.vehicle.price)}</span></p>
                            </>
                          ) : <span className="text-[11px] text-[#98a2b3]">Sem imóvel vinculado</span>}
                          {lead.message && <p title={lead.message} className="mt-1 max-w-52 truncate text-[10px] text-[#667085]">{lead.message}</p>}
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${getStage(lead.status).badge}`}>{getStatusLabel(lead.status)}</span>
                        </td>
                        <td className="px-4 py-4">
                          <button type="button" disabled={updatingLeadId === lead.id || lead.status === 'WON' || lead.status === 'LOST'} onClick={() => void handleActionToggle(lead)} className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${lead.needsAction ? 'bg-rose-50 text-rose-700 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>
                            {lead.needsAction ? <Clock3 className="size-3" /> : <BadgeCheck className="size-3" />}
                            {lead.needsAction ? 'Marcar concluída' : 'Sem pendência'}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-[10px] text-[#667085]">
                          <span className="inline-flex items-center gap-1"><CalendarDays className="size-3" />{formatDate(lead.createdAt)}</span>
                          {lead.source && <span className="mt-1 block text-[9px] text-[#98a2b3]">{lead.source}</span>}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <label className="relative inline-flex items-center">
                            <select aria-label={`Alterar etapa de ${lead.name}`} disabled={updatingLeadId === lead.id} value={lead.status} onChange={event => requestMove(lead, event.target.value as LeadStatus)} className="h-8 appearance-none rounded-md border border-[#e0e3e5] bg-white py-0 pl-2.5 pr-7 text-[10px] font-semibold text-[#343a46] outline-none transition hover:bg-[#f7f9fb] disabled:opacity-60">
                              {statusOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                            {updatingLeadId === lead.id ? <LoaderCircle className="pointer-events-none absolute right-2 size-3 animate-spin text-[#b70011]" /> : <ChevronDown className="pointer-events-none absolute right-2 size-3 text-[#667085]" />}
                          </label>
                        </td>
                      </tr>
                    ))}
                    {!pageLeads.length && (
                      <tr><td colSpan={7} className="px-4 py-14 text-center">
                        <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                          <span className="grid size-11 place-items-center rounded-xl bg-[#f2f4f6] text-[#667085]"><Search className="size-5" /></span>
                          <p className="text-sm font-semibold text-[#191c1e]">Nenhum lead encontrado</p>
                          <p className="text-xs text-[#667085]">Tente ajustar os filtros ou cadastre um novo contato.</p>
                        </div>
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <footer className="flex flex-col gap-3 border-t border-[#e0e3e5] bg-[#f7f9fb]/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] text-[#667085]">Exibindo <strong className="text-[#343a46]">{firstItem}–{lastItem}</strong> de <strong className="text-[#343a46]">{filteredLeads.length}</strong> leads carregados</p>
                <div className="flex items-center justify-end gap-1.5">
                  <button type="button" onClick={() => setPage(value => Math.max(1, value - 1))} disabled={currentPage <= 1} aria-label="Página anterior" className="grid size-8 place-items-center rounded-md border border-[#e0e3e5] bg-white text-[#59637b] hover:bg-[#f2f4f6] disabled:opacity-40"><ArrowRight className="size-3.5 rotate-180" /></button>
                  {Array.from({ length: pageCount }, (_, index) => index + 1).map(pageNumber => (
                    <button key={pageNumber} type="button" onClick={() => setPage(pageNumber)} aria-current={pageNumber === currentPage ? 'page' : undefined} className={`grid size-8 place-items-center rounded-md text-[11px] font-bold ${pageNumber === currentPage ? 'bg-[#dc2626] text-white' : 'border border-[#e0e3e5] bg-white text-[#343a46] hover:bg-[#f2f4f6]'}`}>{pageNumber}</button>
                  ))}
                  <button type="button" onClick={() => setPage(value => Math.min(pageCount, value + 1))} disabled={currentPage >= pageCount} aria-label="Próxima página" className="grid size-8 place-items-center rounded-md border border-[#e0e3e5] bg-white text-[#59637b] hover:bg-[#f2f4f6] disabled:opacity-40"><ArrowRight className="size-3.5" /></button>
                  <button type="button" onClick={() => void refreshLeads()} disabled={refreshing} title="Atualizar lista" aria-label="Atualizar lista" className="ml-1 grid size-8 place-items-center rounded-md border border-[#e0e3e5] bg-white text-[#59637b] hover:bg-[#f2f4f6] disabled:opacity-50"><LoaderCircle className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} /></button>
                </div>
              </footer>
            </>
          )}
        </section>

        <section aria-label="Etapas do atendimento" className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {[
            { number: '01', title: 'Entrada e triagem', detail: `${leads.filter(lead => lead.status === 'NEW').length} leads aguardam primeiro contato.`, tone: 'bg-blue-100 text-blue-800' },
            { number: '02', title: 'Negociação e proposta', detail: `${leads.filter(lead => ['NEGOTIATING', 'VISIT_SCHEDULED', 'PROPOSAL_SENT'].includes(lead.status)).length} negociações em andamento, visita ou proposta.`, tone: 'bg-amber-100 text-amber-800' },
            { number: '03', title: 'Fechamento', detail: `${wonLeads.length} vendas realizadas.`, tone: 'bg-emerald-100 text-emerald-800' },
          ].map(item => (
            <article key={item.number} className="flex items-start gap-3 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-[10px] font-extrabold ${item.tone}`}>{item.number}</span>
              <div>
                <h3 className="text-xs font-bold text-[#191c1e]">{item.title}</h3>
                <p className="mt-1 text-[11px] leading-5 text-[#667085]">{item.detail}</p>
              </div>
            </article>
          ))}
        </section>
      </div>

      {pendingMove && (
        <LeadMoveDialog
          lead={pendingMove.lead}
          target={pendingMove.status}
          onCancel={() => setPendingMove(null)}
          onConfirm={async extras => {
            const { lead, status, index } = pendingMove;
            setPendingMove(null);
            await performMove(lead, status, index, extras);
          }}
        />
      )}
      {openLeadId && <LeadDrawer leadId={openLeadId} onClose={() => setOpenLeadId(null)} />}
    </DashboardLayout>
  );
}
