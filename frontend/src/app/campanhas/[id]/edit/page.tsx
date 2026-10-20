'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/authContext';
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ImagePlus,
  Info,
  Link2,
  LoaderCircle,
  Megaphone,
  Save,
} from 'lucide-react';

type CampaignStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

interface CampaignData {
  id: string;
  name: string;
  description: string | null;
  startAt: string;
  endAt: string;
  status: CampaignStatus;
  coverImage: string | null;
  slug: string;
  vehicles: Array<{ id: string }>;
  createdAt: string;
  updatedAt: string;
}

const formatPreviewDate = (value: string) => value
  ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR')
  : 'Defina a data';

export default function EditCampaignPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, fetch: authFetch } = useAuth();
  const [campaign, setCampaign] = useState<CampaignData | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    startAt: '',
    endAt: '',
    status: 'DRAFT' as CampaignStatus,
    coverImage: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [initialLoad, setInitialLoad] = useState(true);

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
          const result = await response.json().catch(() => ({}));
          throw new Error(result.message || 'Não foi possível carregar a campanha.');
        }

        const data = await response.json() as CampaignData;
        if (!cancelled) {
          setCampaign(data);
          setFormData({
            name: data.name,
            description: data.description || '',
            startAt: data.startAt.split('T')[0],
            endAt: data.endAt.split('T')[0],
            status: data.status,
            coverImage: data.coverImage || '',
          });
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar campanha.');
      } finally {
        if (!cancelled) setInitialLoad(false);
      }
    };

    void fetchCampaign();
    return () => { cancelled = true; };
  }, [authFetch, id, user]);

  const handleChange = <K extends keyof typeof formData>(field: K, value: typeof formData[K]) => {
    setFormData(previous => ({ ...previous, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!formData.name.trim() || !formData.startAt || !formData.endAt) {
      setError('Preencha o nome e o período da campanha antes de salvar.');
      return;
    }
    if (new Date(`${formData.endAt}T12:00:00`) < new Date(`${formData.startAt}T12:00:00`)) {
      setError('A data de término precisa ser igual ou posterior à data de início.');
      return;
    }

    setSaving(true);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/campaigns/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description,
          startAt: new Date(`${formData.startAt}T12:00:00`).toISOString(),
          endAt: new Date(`${formData.endAt}T12:00:00`).toISOString(),
          status: formData.status,
          coverImage: formData.coverImage.trim() || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update campaign');
      }

      setSuccess('Campanha atualizada com sucesso.');
      window.setTimeout(() => router.push(`/campanhas/${id}`), 900);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar campanha.');
    } finally {
      setSaving(false);
    }
  };

  const statusPreview = formData.status === 'PUBLISHED'
    ? { label: 'Publicada', className: 'bg-[#b70011] text-white' }
    : formData.status === 'ARCHIVED'
      ? { label: 'Arquivada', className: 'bg-[#e0e3e5] text-[#475467]' }
      : { label: 'Rascunho', className: 'bg-white/90 text-[#343a46]' };
  const statusDescription = formData.status === 'PUBLISHED'
    ? 'A campanha está publicada e disponível na vitrine pública durante o período definido.'
    : formData.status === 'ARCHIVED'
      ? 'A campanha fica arquivada e deixa de aparecer como ativa na vitrine.'
      : 'A campanha permanece como rascunho até ser publicada.';

  if (initialLoad) {
    return (
      <DashboardLayout>
        <div className="grid min-h-64 place-items-center text-sm text-[#667085]">
          <span className="inline-flex items-center gap-2"><LoaderCircle className="size-4 animate-spin text-[#b70011]" /> Carregando campanha...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (!campaign) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-3xl rounded-xl border border-[#e0e3e5] bg-white p-8 text-center shadow-sm">
          <Info className="mx-auto size-7 text-[#b70011]" />
          <h1 className="mt-3 text-lg font-bold text-[#191c1e]">Não foi possível abrir esta campanha</h1>
          <p className="mt-1 text-sm text-[#667085]">{error ?? 'A campanha não foi encontrada na revenda ativa.'}</p>
          <Button type="button" variant="secondary" onClick={() => router.push('/campanhas')} className="mt-5 gap-2 border border-[#e0e3e5] bg-white text-[#343a46]">
            <ArrowLeft className="size-4" /> Voltar para campanhas
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1440px] pb-8">
        <header className="mb-5 flex flex-col gap-4 border-b border-[#e6e8ea] pb-5">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-[#667085]">
            <span>Canais</span><ChevronRight className="size-3" /><button type="button" onClick={() => router.push('/campanhas')} className="hover:text-[#b70011]">Campanhas</button><ChevronRight className="size-3" /><span className="text-[#b70011]">Editar campanha</span>
          </nav>
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <h1 className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e] sm:text-3xl">Editar campanha</h1>
                <span className="rounded-full bg-[#f2f4f6] px-2.5 py-1 text-[10px] font-bold text-[#59637b]">{campaign.vehicles.length} veículos vinculados</span>
              </div>
              <p className="max-w-3xl text-sm leading-6 text-[#667085]">Atualize as informações, o período de veiculação e a apresentação da campanha.</p>
            </div>
            <Button type="button" variant="secondary" onClick={() => router.push(`/campanhas/${id}`)} className="gap-2 border border-[#e0e3e5] bg-white text-[#343a46] hover:bg-[#f2f4f6]">
              <ArrowLeft className="size-4" /> Voltar para detalhes
            </Button>
          </div>
        </header>

        {(success || error) && <div role={error ? 'alert' : 'status'} className={`mb-5 flex items-center gap-2 rounded-lg border p-3 text-sm ${error ? 'border-[#f0b8b5] bg-[#fff4f3] text-[#93000b]' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
          {error ? <Info className="size-4 shrink-0" /> : <CheckCircle2 className="size-4 shrink-0" />}{error ?? success}
        </div>}

        <section aria-label="Edição da campanha" className="mb-5 rounded-xl border border-[#e0e3e5] bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-4">
          <div className="grid gap-2 md:grid-cols-3">
            {[
              { number: '1', title: 'Informações e vigência', label: 'Dados da campanha', active: true },
              { number: '2', title: 'Veículos participantes', label: `${campaign.vehicles.length} vinculados`, active: false },
              { number: '3', title: 'Página pública', label: `/${campaign.slug}`, active: false },
            ].map(step => (
              <div key={step.number} className={`flex min-w-0 items-center gap-3 rounded-lg p-2.5 ${step.active ? 'bg-[#f2f4f6]' : ''}`}>
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg text-sm font-bold ${step.active ? 'bg-[#dc2626] text-white' : 'bg-[#e6e8ea] text-[#667085]'}`}>{step.number}</span>
                <span className="min-w-0"><span className={`block text-[9px] font-bold uppercase tracking-wide ${step.active ? 'text-[#b70011]' : 'text-[#667085]'}`}>{step.label}</span><span className="block truncate text-xs font-semibold text-[#343a46]">{step.title}</span></span>
              </div>
            ))}
          </div>
        </section>

        <form onSubmit={handleSubmit}>
          <div className="grid items-start gap-5 lg:grid-cols-12 lg:gap-6">
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
              <section className="flex flex-col gap-4 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef0f2] pb-3">
                  <h2 className="flex items-center gap-2 [font-family:'Space_Grotesk',sans-serif] text-lg font-semibold text-[#191c1e]"><Megaphone className="size-5 text-[#b70011]" /> Dados principais</h2>
                  <span className="rounded-full bg-[#fff1f0] px-2.5 py-1 text-[10px] font-bold text-[#b70011]">* Obrigatório</span>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="campaign-name" className="flex justify-between gap-2 text-xs font-semibold text-[#343a46]"><span>Nome da campanha *</span><span className="text-[10px] font-normal text-[#667085]">Visível na vitrine</span></label>
                  <input id="campaign-name" type="text" required maxLength={120} value={formData.name} onChange={event => handleChange('name', event.target.value)} placeholder="Ex.: Festival de seminovos" className="h-11 w-full rounded-lg border border-[#e0e3e5] px-3 text-sm outline-none placeholder:text-[#98a2b3] focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="campaign-description" className="flex justify-between gap-2 text-xs font-semibold text-[#343a46]"><span>Descrição e condições</span><span className="text-[10px] font-normal text-[#667085]">{formData.description.length} / 500</span></label>
                  <textarea id="campaign-description" rows={4} maxLength={500} value={formData.description} onChange={event => handleChange('description', event.target.value)} placeholder="Descreva as condições especiais e os benefícios da campanha..." className="w-full resize-y rounded-lg border border-[#e0e3e5] p-3 text-sm leading-6 outline-none placeholder:text-[#98a2b3] focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="campaign-start" className="text-xs font-semibold text-[#343a46]">Data de início *</label>
                    <span className="relative block"><input id="campaign-start" type="date" required value={formData.startAt} onChange={event => handleChange('startAt', event.target.value)} className="h-11 w-full rounded-lg border border-[#e0e3e5] px-3 pr-10 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /><CalendarDays className="pointer-events-none absolute right-3 top-3 size-4 text-[#667085]" /></span>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="campaign-end" className="text-xs font-semibold text-[#343a46]">Data de término *</label>
                    <span className="relative block"><input id="campaign-end" type="date" required min={formData.startAt || undefined} value={formData.endAt} onChange={event => handleChange('endAt', event.target.value)} className="h-11 w-full rounded-lg border border-[#e0e3e5] px-3 pr-10 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /><CalendarDays className="pointer-events-none absolute right-3 top-3 size-4 text-[#667085]" /></span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="campaign-status" className="text-xs font-semibold text-[#343a46]">Status da publicação</label>
                  <select id="campaign-status" value={formData.status} onChange={event => handleChange('status', event.target.value as CampaignStatus)} className="h-11 w-full rounded-lg border border-[#e0e3e5] bg-white px-3 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10">
                    <option value="DRAFT">Rascunho</option>
                    <option value="PUBLISHED">Publicada</option>
                    <option value="ARCHIVED">Arquivada</option>
                  </select>
                  <p className="text-[10px] leading-4 text-[#667085]">{statusDescription}</p>
                </div>
              </section>

              <section className="flex flex-col gap-4 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-[#eef0f2] pb-3"><h2 className="flex items-center gap-2 [font-family:'Space_Grotesk',sans-serif] text-lg font-semibold text-[#191c1e]"><ImagePlus className="size-5 text-[#b70011]" /> Capa e identidade visual</h2><span className="text-[10px] text-[#667085]">Imagem principal</span></div>
                <div className="space-y-1.5">
                  <label htmlFor="campaign-cover" className="text-xs font-semibold text-[#343a46]">URL da imagem de capa</label>
                  <span className="relative block"><Link2 className="absolute left-3 top-3 size-4 text-[#667085]" /><input id="campaign-cover" type="url" value={formData.coverImage} onChange={event => handleChange('coverImage', event.target.value)} placeholder="https://exemplo.com/banner.jpg" className="h-11 w-full rounded-lg border border-[#e0e3e5] py-2 pl-10 pr-3 text-sm outline-none focus:border-[#b70011] focus:ring-2 focus:ring-[#b70011]/10" /></span>
                  <p className="text-[10px] leading-4 text-[#667085]">Informe uma imagem pública para destacar a campanha na vitrine.</p>
                </div>
                <div className="relative flex aspect-[2.1/1] min-h-32 items-center justify-center overflow-hidden rounded-lg bg-[#f2f4f6]" style={formData.coverImage ? { backgroundImage: `linear-gradient(to top,rgba(0,0,0,.45),rgba(0,0,0,.04)),url("${formData.coverImage}")`, backgroundPosition: 'center', backgroundSize: 'cover' } : undefined}>
                  <div className="flex flex-col items-center gap-2 rounded-lg bg-white/90 px-4 py-3 text-center text-[#667085] backdrop-blur-sm"><ImagePlus className="size-6 text-[#b70011]" /><span className="text-xs font-semibold">{formData.coverImage ? 'Prévia da capa' : 'Adicione uma URL para visualizar a capa'}</span></div>
                </div>
              </section>
            </div>

            <aside className="flex min-w-0 flex-col gap-5 lg:col-span-5">
              <section className="flex flex-col gap-4 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-5">
                <div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-sm font-bold text-[#191c1e]"><BadgeCheck className="size-4 text-[#b70011]" /> Prévia da campanha</h2><span className="rounded bg-[#f2f4f6] px-2 py-1 text-[9px] font-bold uppercase text-[#667085]">Vitrine digital</span></div>
                <article className="overflow-hidden rounded-xl bg-[#f2f4f6]">
                  <div className="relative flex aspect-[16/9] items-end justify-between gap-3 overflow-hidden bg-gradient-to-br from-[#343a46] via-[#667085] to-[#b70011] p-3" style={formData.coverImage ? { backgroundImage: `linear-gradient(to top,rgba(0,0,0,.72),rgba(0,0,0,.12)),url("${formData.coverImage}")`, backgroundPosition: 'center', backgroundSize: 'cover' } : undefined}>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <div className="relative z-10 flex flex-wrap items-center gap-2 self-start"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusPreview.className}`}>{statusPreview.label}</span><span className="rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white">{campaign.vehicles.length} veículos</span></div>
                    <div className="relative z-10 text-right text-white"><p className="text-[9px] font-bold uppercase text-white/75">Período</p><p className="text-[11px] font-bold">{formatPreviewDate(formData.startAt)} – {formatPreviewDate(formData.endAt)}</p></div>
                    {!formData.coverImage && <ImagePlus className="absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 text-white/75" />}
                  </div>
                  <div className="space-y-2 p-4"><h3 className="truncate [font-family:'Space_Grotesk',sans-serif] text-base font-bold text-[#191c1e]">{formData.name || 'Nome da campanha'}</h3><p className="line-clamp-3 min-h-12 text-xs leading-5 text-[#667085]">{formData.description || 'A descrição e as condições aparecerão aqui.'}</p><div className="flex items-center justify-between border-t border-[#e0e3e5] pt-2 text-[10px] font-semibold text-[#667085]"><span className="inline-flex items-center gap-1"><CarFront className="size-3 text-[#b70011]" /> {campaign.vehicles.length} veículos vinculados</span><span className="inline-flex items-center gap-1 text-[#b70011]">Página pública <ChevronRight className="size-3" /></span></div></div>
                </article>
                <p className="text-center text-[10px] text-[#667085]">A prévia acompanha as alterações do formulário.</p>
              </section>

              <section className="flex flex-col gap-3 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-5">
                <div className="flex items-center gap-2"><Clock3 className="size-4 text-[#b70011]" /><h2 className="text-sm font-bold text-[#191c1e]">Resumo da campanha</h2></div>
                <dl className="space-y-3 rounded-lg bg-[#f7f9fb] p-3.5">
                  <div className="flex items-center justify-between gap-3"><dt className="text-xs text-[#667085]">Status atual</dt><dd className="rounded-full bg-[#fff1f0] px-2 py-0.5 text-[10px] font-bold text-[#b70011]">{statusPreview.label}</dd></div>
                  <div className="flex items-center justify-between gap-3"><dt className="text-xs text-[#667085]">Veículos vinculados</dt><dd className="text-xs font-bold tabular-nums text-[#191c1e]">{campaign.vehicles.length}</dd></div>
                  <div className="flex items-center justify-between gap-3"><dt className="text-xs text-[#667085]">Criada em</dt><dd className="text-xs font-semibold text-[#191c1e]">{new Date(campaign.createdAt).toLocaleDateString('pt-BR')}</dd></div>
                  <div className="flex items-center justify-between gap-3"><dt className="text-xs text-[#667085]">Última atualização</dt><dd className="text-xs font-semibold text-[#191c1e]">{new Date(campaign.updatedAt).toLocaleDateString('pt-BR')}</dd></div>
                </dl>
                <div className="flex items-start gap-2 rounded-lg border border-[#e6e8ea] bg-white p-3 text-[10px] leading-4 text-[#667085]"><Info className="mt-0.5 size-3.5 shrink-0 text-[#51596f]" /> As alterações serão publicadas conforme o status selecionado ao salvar.</div>
              </section>
            </aside>
          </div>

          <footer className="mt-5 flex flex-col-reverse items-start justify-between gap-3 border-t border-[#e0e3e5] bg-[#f7f9fb] py-4 sm:flex-row sm:items-center">
            <p className="flex items-center gap-2 text-[10px] text-[#667085]"><CheckCircle2 className="size-4 text-emerald-700" /> As informações atualizadas serão aplicadas à campanha.</p>
            <div className="flex w-full gap-2 sm:w-auto">
              <Button type="button" variant="secondary" onClick={() => router.push(`/campanhas/${id}`)} disabled={saving} className="flex-1 border border-[#e0e3e5] bg-white text-[#343a46] sm:flex-none">Cancelar</Button>
              <Button type="submit" disabled={saving} className="flex-1 gap-2 bg-[#dc2626] font-bold text-white hover:bg-[#b70011] sm:flex-none">{saving ? <><LoaderCircle className="size-4 animate-spin" /> Salvando...</> : <><Save className="size-4" /> Salvar alterações</>}</Button>
            </div>
          </footer>
        </form>
      </div>
    </DashboardLayout>
  );
}