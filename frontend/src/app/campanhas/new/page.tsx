'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  CarFront,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  CloudUpload,
  Eye,
  ImagePlus,
  Link2,
  Megaphone,
  Search,
  Share2,
  Store,
  Tag,
} from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/authContext';
import { formatPrice } from '@/lib/utils';

type CampaignStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

interface CampaignVehicle {
  id: string;
  brand: string;
  model: string;
  version?: string | null;
  year: number;
  mileage: number;
  price: number;
  color?: string | null;
  mediaUrls?: string[];
}

interface VehicleListResponse {
  data: CampaignVehicle[];
  total: number;
}

const formatPreviewDate = (value: string) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR')
  : 'Defina a data';

export default function NewCampaignPage() {
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    startAt: '',
    endAt: '',
    status: 'DRAFT' as CampaignStatus,
    coverImage: '',
  });
  const [vehicles, setVehicles] = useState<CampaignVehicle[]>([]);
  const [vehiclesTotal, setVehiclesTotal] = useState(0);
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>([]);
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehicleError, setVehicleError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const loadVehicles = async () => {
      try {
        const params = new URLSearchParams({ page: '1', limit: '100', status: 'AVAILABLE' });
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles?${params}`);
        if (!response.ok) throw new Error('Não foi possível carregar os veículos disponíveis.');
        const result = await response.json() as VehicleListResponse;
        if (!cancelled) {
          setVehicles(result.data ?? []);
          setVehiclesTotal(result.total ?? result.data?.length ?? 0);
        }
      } catch (err: unknown) {
        if (!cancelled) setVehicleError(err instanceof Error ? err.message : 'Erro ao carregar veículos.');
      } finally {
        if (!cancelled) setVehiclesLoading(false);
      }
    };
    void loadVehicles();
    return () => { cancelled = true; };
  }, [authFetch, user]);

  const handleChange = <K extends keyof typeof formData>(field: K, value: typeof formData[K]) => {
    setFormData(previous => ({ ...previous, [field]: value }));
  };

  const toggleVehicle = (id: string) => {
    setSelectedVehicleIds(previous => previous.includes(id)
      ? previous.filter(vehicleId => vehicleId !== id)
      : [...previous, id]);
  };

  const createCampaign = async (status: CampaignStatus) => {
    setError(null);
    setSuccess(null);
    if (!formData.name.trim() || !formData.startAt || !formData.endAt) {
      setError('Preencha o nome e o período da campanha antes de salvar.');
      return;
    }
    if (new Date(formData.endAt) < new Date(formData.startAt)) {
      setError('A data de término precisa ser igual ou posterior à data de início.');
      return;
    }

    setLoading(true);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          name: formData.name.trim(),
          startAt: new Date(`${formData.startAt}T12:00:00`).toISOString(),
          endAt: new Date(`${formData.endAt}T12:00:00`).toISOString(),
          status,
          vehicleIds: selectedVehicleIds,
        }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Não foi possível criar a campanha.');
      }
      const campaign = await response.json() as { id: string };
      setSuccess(status === 'DRAFT' ? 'Rascunho salvo.' : 'Campanha criada com sucesso!');
      window.setTimeout(() => router.push(`/campanhas/${campaign.id}`), 900);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao criar campanha.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void createCampaign(formData.status);
  };

  const filteredVehicles = vehicles.filter(vehicle => {
    const query = vehicleSearch.trim().toLocaleLowerCase('pt-BR');
    return !query || `${vehicle.brand} ${vehicle.model} ${vehicle.version ?? ''} ${vehicle.color ?? ''}`
      .toLocaleLowerCase('pt-BR').includes(query);
  });
  const statusPreview = formData.status === 'PUBLISHED'
    ? { label: 'Ativa', className: 'bg-[#b70011] text-white' }
    : formData.status === 'ARCHIVED'
      ? { label: 'Arquivada', className: 'bg-[#e0e3e5] text-[#475467]' }
      : { label: 'Rascunho', className: 'bg-white/90 text-[#343a46]' };
  const channels = [
    { name: 'WhatsApp', description: 'Compartilhamento com leads', icon: Share2, enabled: true, tone: 'bg-emerald-50 text-emerald-700' },
    { name: 'Portal da loja', description: 'Destaque na vitrine digital', icon: Store, enabled: true, tone: 'bg-[#fff1f0] text-[#b70011]' },
    { name: 'Webmotors', description: 'Distribuição da campanha', icon: CarFront, enabled: true, tone: 'bg-[#fff1f0] text-[#b70011]' },
    { name: 'Outros marketplaces', description: 'Integração futura', icon: Share2, enabled: false, tone: 'bg-blue-50 text-blue-700' },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1440px] pb-8">
        <header className="mb-5 flex flex-col gap-4 border-b border-[#e6e8ea] pb-5">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-[#667085]">
            <span>Canais</span><ChevronRight className="size-3" /><Link href="/campanhas" className="hover:text-[#b70011]">Campanhas</Link><ChevronRight className="size-3" /><span className="text-[#b70011]">Nova campanha</span>
          </nav>
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h1 className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e] sm:text-3xl">Nova campanha</h1>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-[#667085]">Configure a divulgação, defina a vigência e selecione os veículos que farão parte da campanha.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" onClick={() => router.push('/campanhas')} className="gap-2 border border-[#e0e3e5] bg-white text-[#343a46] hover:bg-[#f2f4f6]"><ArrowLeft className="size-4" /> Voltar para campanhas</Button>
              <Button type="button" variant="secondary" disabled={loading} onClick={() => void createCampaign('DRAFT')} className="bg-[#eceef0] text-[#343a46] hover:bg-[#e0e3e5]">Salvar como rascunho</Button>
            </div>
          </div>
        </header>

        <section aria-label="Etapas da campanha" className="mb-5 rounded-xl border border-[#e0e3e5] bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-4">
          <div className="grid gap-2 md:grid-cols-3">
            {[
              { number: '1', title: 'Informações e vigência', label: 'Etapa atual' },
              { number: '2', title: 'Veículos selecionados', label: 'Seleção do estoque' },
              { number: '3', title: 'Canais de divulgação', label: 'Distribuição' },
            ].map((step, index) => (
              <div key={step.number} className={`flex min-w-0 items-center gap-3 rounded-lg p-2.5 ${index === 0 ? 'bg-[#f2f4f6]' : ''}`}>
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg text-sm font-bold ${index === 0 ? 'bg-[#dc2626] text-white' : 'bg-[#e6e8ea] text-[#667085]'}`}>{step.number}</span>
                <span className="min-w-0"><span className={`block text-[9px] font-bold uppercase tracking-wide ${index === 0 ? 'text-[#b70011]' : 'text-[#667085]'}`}>{step.label}</span><span className="block truncate text-xs font-semibold text-[#343a46]">{step.title}</span></span>
              </div>
            ))}
          </div>
        </section>

        {(error || success) && <div role={error ? 'alert' : 'status'} className={`mb-5 rounded-lg border p-3 text-sm ${error ? 'border-[#f0b8b5] bg-[#fff4f3] text-[#93000b]' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{error ?? success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="grid items-start gap-5 lg:grid-cols-12 lg:gap-6">
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
              <section className="flex flex-col gap-4 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef0f2] pb-3"><h2 className="flex items-center gap-2 [font-family:'Space_Grotesk',sans-serif] text-lg font-semibold text-[#191c1e]"><Megaphone className="size-5 text-[#b70011]" /> Dados principais</h2><span className="rounded-full bg-[#fff1f0] px-2.5 py-1 text-[10px] font-bold text-[#b70011]">* Obrigatório</span></div>
                <div className="space-y-1.5"><label htmlFor="campaign-name" className="flex justify-between gap-2 text-xs font-semibold text-[#343a46]"><span>Nome da campanha *</span><span className="text-[10px] font-normal text-[#667085]">Visível no anúncio</span></label><input id="campaign-name" value={formData.name} onChange={event => handleChange('name', event.target.value)} required maxLength={120} placeholder="Ex.: Feirão de seminovos" className="h-11 w-full rounded-lg border border-[#e0e3e5] px-3 text-sm outline-none placeholder:text-[#98a2b3] focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /></div>
                <div className="space-y-1.5"><label htmlFor="campaign-description" className="flex justify-between gap-2 text-xs font-semibold text-[#343a46]"><span>Descrição e condições</span><span className="text-[10px] font-normal text-[#667085]">{formData.description.length} / 500</span></label><textarea id="campaign-description" value={formData.description} onChange={event => handleChange('description', event.target.value)} maxLength={500} rows={4} placeholder="Descreva as condições especiais e os benefícios da campanha..." className="w-full resize-y rounded-lg border border-[#e0e3e5] p-3 text-sm leading-6 outline-none placeholder:text-[#98a2b3] focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5"><label htmlFor="campaign-start" className="text-xs font-semibold text-[#343a46]">Data de início *</label><div className="relative"><input id="campaign-start" type="date" value={formData.startAt} onChange={event => handleChange('startAt', event.target.value)} required className="h-11 w-full rounded-lg border border-[#e0e3e5] px-3 pr-10 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /><CalendarDays className="pointer-events-none absolute right-3 top-3 size-4 text-[#667085]" /></div></div>
                  <div className="space-y-1.5"><label htmlFor="campaign-end" className="text-xs font-semibold text-[#343a46]">Data de término *</label><div className="relative"><input id="campaign-end" type="date" min={formData.startAt || undefined} value={formData.endAt} onChange={event => handleChange('endAt', event.target.value)} required className="h-11 w-full rounded-lg border border-[#e0e3e5] px-3 pr-10 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /><CalendarDays className="pointer-events-none absolute right-3 top-3 size-4 text-[#667085]" /></div></div>
                </div>
                <div className="space-y-1.5"><label htmlFor="campaign-status" className="text-xs font-semibold text-[#343a46]">Status da publicação</label><select id="campaign-status" value={formData.status} onChange={event => handleChange('status', event.target.value as CampaignStatus)} className="h-11 w-full rounded-lg border border-[#e0e3e5] bg-white px-3 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10"><option value="DRAFT">Rascunho</option><option value="PUBLISHED">Publicada</option><option value="ARCHIVED">Arquivada</option></select></div>
              </section>

              <section className="flex flex-col gap-4 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-[#eef0f2] pb-3"><h2 className="flex items-center gap-2 [font-family:'Space_Grotesk',sans-serif] text-lg font-semibold text-[#191c1e]"><ImagePlus className="size-5 text-[#b70011]" /> Capa e identidade visual</h2><span className="text-[10px] text-[#667085]">Imagem principal</span></div>
                <div className="space-y-1.5"><label htmlFor="campaign-cover" className="text-xs font-semibold text-[#343a46]">URL da imagem de capa</label><div className="relative"><Link2 className="absolute left-3 top-3 size-4 text-[#667085]" /><input id="campaign-cover" type="url" value={formData.coverImage} onChange={event => handleChange('coverImage', event.target.value)} placeholder="https://exemplo.com/banner.jpg" className="h-11 w-full rounded-lg border border-[#e0e3e5] py-2 pl-10 pr-3 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /></div><p className="text-[10px] leading-4 text-[#667085]">A API recebe uma URL pública; upload de arquivo será conectado depois.</p></div>
                <div className="relative flex aspect-[2.1/1] min-h-32 items-center justify-center overflow-hidden rounded-lg bg-[#f2f4f6]" style={formData.coverImage ? { backgroundImage: `url("${formData.coverImage}")`, backgroundPosition: 'center', backgroundSize: 'cover' } : undefined}><div className="flex flex-col items-center gap-2 rounded-lg bg-white/90 px-4 py-3 text-center text-[#667085] backdrop-blur-sm"><CloudUpload className="size-6 text-[#b70011]" /><span className="text-xs font-semibold">{formData.coverImage ? 'Prévia da capa' : 'Adicione uma URL para visualizar a capa'}</span></div></div>
              </section>

              <section className="flex flex-col gap-4 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
                <div className="flex items-center gap-2 border-b border-[#eef0f2] pb-3"><Share2 className="size-5 text-[#b70011]" /><h2 className="[font-family:'Space_Grotesk',sans-serif] text-lg font-semibold text-[#191c1e]">Canais de divulgação</h2><span className="ml-auto rounded-full bg-[#f2f4f6] px-2 py-1 text-[9px] font-bold uppercase text-[#667085]">Demonstração</span></div>
                <div className="grid gap-2 sm:grid-cols-2">{channels.map(channel => { const Icon = channel.icon; return <label key={channel.name} className="flex cursor-not-allowed items-center justify-between gap-3 rounded-lg bg-[#f7f9fb] p-3 opacity-80"><span className="flex min-w-0 items-center gap-2.5"><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${channel.tone}`}><Icon className="size-4" /></span><span className="min-w-0"><span className="block truncate text-xs font-semibold text-[#343a46]">{channel.name}</span><span className="block truncate text-[10px] text-[#667085]">{channel.description}</span></span></span><input type="checkbox" checked={channel.enabled} readOnly disabled aria-label={`${channel.name} (demonstração)`} className="size-4 accent-[#b70011]" /></label>; })}</div>
                <p className="flex items-start gap-1.5 text-[10px] leading-4 text-[#667085]"><CircleHelp className="mt-0.5 size-3.5 shrink-0" /> Integração e envio pelos canais serão definidos em uma etapa futura.</p>
              </section>
            </div>

            <aside className="flex min-w-0 flex-col gap-5 lg:col-span-5">
              <section className="flex flex-col gap-3 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-5">
                <div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-sm font-bold text-[#191c1e]"><Eye className="size-4 text-[#b70011]" /> Prévia da campanha</h2><span className="rounded bg-[#f2f4f6] px-2 py-1 text-[9px] font-bold uppercase text-[#667085]">Vitrine digital</span></div>
                <article className="overflow-hidden rounded-xl bg-[#f2f4f6]"><div className="relative flex aspect-[16/9] items-end justify-between gap-3 overflow-hidden bg-gradient-to-br from-[#343a46] via-[#667085] to-[#b70011] p-3" style={formData.coverImage ? { backgroundImage: `linear-gradient(to top,rgba(0,0,0,.72),rgba(0,0,0,.12)),url("${formData.coverImage}")`, backgroundPosition: 'center', backgroundSize: 'cover' } : undefined}><div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" /><div className="relative z-10 flex flex-wrap items-center gap-2 self-start"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusPreview.className}`}>{statusPreview.label}</span><span className="rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white">{selectedVehicleIds.length} veículos</span></div><div className="relative z-10 text-right text-white"><p className="text-[9px] font-bold uppercase text-white/75">Vigência</p><p className="text-[11px] font-bold">{formatPreviewDate(formData.startAt)} – {formatPreviewDate(formData.endAt)}</p></div>{!formData.coverImage && <ImagePlus className="absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 text-white/75" />}</div><div className="space-y-2 p-4"><h3 className="truncate [font-family:'Space_Grotesk',sans-serif] text-base font-bold text-[#191c1e]">{formData.name || 'Nome da campanha'}</h3><p className="line-clamp-3 min-h-12 text-xs leading-5 text-[#667085]">{formData.description || 'A descrição e as condições aparecerão aqui.'}</p><div className="flex items-center justify-between border-t border-[#e0e3e5] pt-2 text-[10px] font-semibold text-[#667085]"><span className="inline-flex items-center gap-1"><Tag className="size-3 text-[#b70011]" /> {selectedVehicleIds.length} veículos vinculados</span><span className="inline-flex items-center gap-1 text-[#b70011]">Ver veículos <ChevronRight className="size-3" /></span></div></div></article>
                <p className="text-center text-[10px] text-[#667085]">A prévia acompanha o formulário em tempo real.</p>
              </section>

              <section className="flex flex-col gap-3 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-5">
                <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-sm font-bold text-[#191c1e]"><CarFront className="size-4 text-[#b70011]" /> Vincular veículos do estoque</h2><span className="rounded-full bg-[#fff1f0] px-2 py-1 text-[10px] font-bold text-[#b70011]">{selectedVehicleIds.length} selecionados</span></div>
                <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#667085]" /><input type="search" value={vehicleSearch} onChange={event => setVehicleSearch(event.target.value)} placeholder="Buscar modelo, marca ou cor..." className="h-10 w-full rounded-lg border-0 bg-[#f2f4f6] pl-9 pr-3 text-xs outline-none placeholder:text-[#98a2b3] focus:ring-2 focus:ring-[#b70011]/15" /></div>
                {vehicleError && <p role="alert" className="rounded-md bg-[#fff4f3] p-2 text-xs text-[#93000b]">{vehicleError}</p>}
                {vehiclesLoading ? <div className="grid min-h-28 place-items-center text-xs text-[#667085]">Carregando estoque...</div> : filteredVehicles.length ? <div className="flex max-h-[340px] flex-col gap-2 overflow-y-auto pr-1">{filteredVehicles.map(vehicle => { const selected = selectedVehicleIds.includes(vehicle.id); const imageUrl = vehicle.mediaUrls?.[0] ? (/^https?:\/\//.test(vehicle.mediaUrls[0]) ? vehicle.mediaUrls[0] : `${process.env.NEXT_PUBLIC_API_BASE_URL}${vehicle.mediaUrls[0]}`) : ''; return <label key={vehicle.id} className={`flex cursor-pointer items-center gap-2.5 rounded-lg p-2.5 transition ${selected ? 'bg-[#fff4f3]' : 'bg-[#f7f9fb] hover:bg-[#f2f4f6]'}`}><input type="checkbox" checked={selected} onChange={() => toggleVehicle(vehicle.id)} className="size-4 shrink-0 accent-[#b70011]" /><span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-md bg-[#e6e8ea] text-[#98a2b3]">{imageUrl ? <span role="img" aria-label={`${vehicle.brand} ${vehicle.model}`} className="size-full bg-cover bg-center" style={{ backgroundImage: `url("${imageUrl}")` }} /> : <CarFront className="size-5" />}</span><span className="min-w-0 flex-1"><span className="block truncate text-[11px] font-bold text-[#191c1e]">{vehicle.brand} {vehicle.model} {vehicle.version ?? ''}</span><span className="block truncate text-[9px] text-[#667085]">{vehicle.year} • {Number(vehicle.mileage).toLocaleString('pt-BR')} km • {vehicle.color || 'Cor não informada'}</span></span><span className="shrink-0 text-right text-[10px] font-bold tabular-nums text-[#b70011]">{formatPrice(vehicle.price)}</span></label>; })}</div> : <div className="grid min-h-24 place-items-center rounded-lg bg-[#f7f9fb] px-4 text-center text-xs text-[#667085]">{vehicleSearch ? 'Nenhum veículo corresponde à busca.' : 'Nenhum veículo disponível para campanhas.'}</div>}
                <p className="text-[10px] text-[#667085]">{vehicles.length} de {vehiclesTotal} veículos disponíveis carregados.</p>
              </section>
            </aside>
          </div>

          <footer className="mt-5 flex flex-col-reverse items-start justify-between gap-3 border-t border-[#e0e3e5] bg-[#f7f9fb] py-4 sm:flex-row sm:items-center"><p className="flex items-center gap-2 text-[10px] text-[#667085]"><CheckCircle2 className="size-4 text-emerald-700" /> Os veículos selecionados serão vinculados ao salvar.</p><div className="flex w-full gap-2 sm:w-auto"><Button type="button" variant="secondary" onClick={() => router.push('/campanhas')} disabled={loading} className="flex-1 border border-[#e0e3e5] bg-white text-[#343a46] sm:flex-none">Cancelar</Button><Button type="submit" disabled={loading} className="flex-1 gap-2 bg-[#dc2626] font-bold text-white hover:bg-[#b70011] sm:flex-none">{loading ? 'Salvando...' : <><Check className="size-4" /> Criar campanha</>}</Button></div></footer>
        </form>
      </div>
    </DashboardLayout>
  );
}