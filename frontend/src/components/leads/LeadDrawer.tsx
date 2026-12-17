'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Building2, CalendarDays, CarFront, LoaderCircle, Mail, MessageCircle, X } from 'lucide-react';
import { useAuth } from '@/lib/authContext';
import { formatCurrency, formatDateTime, getStage, getStageLabel, whatsappUrl } from '@/lib/leads';
import type { Lead } from '@/lib/leads';

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

interface LeadDrawerProps {
  leadId: string;
  onClose: () => void;
}

export default function LeadDrawer({ leadId, onClose }: LeadDrawerProps) {
  const { fetch: authFetch } = useAuth();
  const [lead, setLead] = useState<Lead | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await authFetch(`${API_URL}/leads/${leadId}`);
        if (!response.ok) throw new Error('Não foi possível carregar o lead.');
        const data = await response.json() as Lead;
        if (!cancelled) {
          setLead(data);
          setError(null);
        }
      } catch (cause: unknown) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erro ao carregar o lead.');
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [authFetch, leadId, reloadKey]);

  const addNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!note.trim()) return;
    setSaving(true);
    try {
      const response = await authFetch(`${API_URL}/leads/${leadId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: note.trim() }),
      });
      if (!response.ok) throw new Error('Não foi possível salvar a nota.');
      setNote('');
      setReloadKey(key => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Erro ao salvar a nota.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/30" role="presentation" onClick={onClose}>
      <aside
        role="dialog"
        aria-label="Detalhes do lead"
        onClick={event => event.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col gap-5 overflow-y-auto bg-white p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="[font-family:'Space_Grotesk',sans-serif] truncate text-lg font-bold text-[#191c1e]">{lead?.name ?? 'Lead'}</h2>
            {lead && <span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${getStage(lead.status).badge}`}>{getStageLabel(lead.status)}</span>}
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="grid size-8 place-items-center rounded-md text-[#59637b] hover:bg-[#f2f4f6]"><X className="size-4" /></button>
        </div>

        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
        {!lead && !error && <div className="flex items-center gap-2 text-sm text-[#667085]"><LoaderCircle className="size-4 animate-spin" /> Carregando...</div>}

        {lead && (
          <>
            <div className="flex flex-wrap gap-2">
              {lead.phone && (
                <a href={whatsappUrl(lead.phone)} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              )}
              {lead.email && (
                <a href={`mailto:${lead.email}`} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e0e3e5] px-3 text-xs font-bold text-[#343a46] hover:bg-[#f2f4f6]">
                  <Mail className="size-4" /> E-mail
                </a>
              )}
            </div>

            <dl className="grid gap-2 text-xs text-[#343a46]">
              {lead.phone && <div className="flex justify-between gap-3"><dt className="text-[#667085]">Telefone</dt><dd>{lead.phone}</dd></div>}
              {lead.email && <div className="flex justify-between gap-3"><dt className="text-[#667085]">E-mail</dt><dd className="truncate">{lead.email}</dd></div>}
              {lead.source && <div className="flex justify-between gap-3"><dt className="text-[#667085]">Origem</dt><dd>{lead.source}</dd></div>}
              {lead.property && <div className="flex justify-between gap-3"><dt className="flex items-center gap-1 text-[#667085]"><Building2 className="size-3.5" /> Imóvel</dt><dd className="text-right">{lead.property.title}{lead.property.city ? ` · ${lead.property.city}` : ''}</dd></div>}
              {!lead.property && lead.vehicle && <div className="flex justify-between gap-3"><dt className="flex items-center gap-1 text-[#667085]"><CarFront className="size-3.5" /> Veículo</dt><dd>{lead.vehicle.brand} {lead.vehicle.model} {lead.vehicle.year}</dd></div>}
              {lead.visitAt && <div className="flex justify-between gap-3"><dt className="flex items-center gap-1 text-[#667085]"><CalendarDays className="size-3.5" /> Visita</dt><dd>{formatDateTime(lead.visitAt)}</dd></div>}
              {lead.proposalAmount != null && <div className="flex justify-between gap-3"><dt className="text-[#667085]">Proposta</dt><dd className="font-semibold">{formatCurrency(lead.proposalAmount)}</dd></div>}
              {lead.lostReason && <div className="flex justify-between gap-3"><dt className="text-[#667085]">Motivo da perda</dt><dd className="text-right">{lead.lostReason}</dd></div>}
            </dl>
            {lead.message && <p className="rounded-lg bg-[#f7f9fb] p-3 text-xs text-[#343a46]">{lead.message}</p>}

            <form onSubmit={addNote} className="grid gap-2">
              <label className="text-[11px] font-semibold text-[#343a46]" htmlFor="lead-note">Nova nota</label>
              <textarea id="lead-note" rows={2} maxLength={2000} value={note} onChange={event => setNote(event.target.value)} className="w-full resize-y rounded-lg border border-[#e0e3e5] px-3 py-2 text-xs outline-none focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/10" />
              <button type="submit" disabled={saving || !note.trim()} className="h-9 self-end rounded-lg bg-[#191c1e] px-4 text-xs font-bold text-white hover:bg-[#343a46] disabled:opacity-60">Adicionar nota</button>
            </form>

            <section aria-label="Histórico">
              <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#667085]">Histórico</h3>
              <ol className="space-y-3 border-l border-[#e0e3e5] pl-4">
                {(lead.activities ?? []).map(activity => (
                  <li key={activity.id} className="text-xs text-[#343a46]">
                    <p className="font-semibold">
                      {activity.type === 'NOTE'
                        ? 'Nota'
                        : `${activity.fromStatus ? getStageLabel(activity.fromStatus) : '—'} → ${activity.toStatus ? getStageLabel(activity.toStatus) : '—'}`}
                    </p>
                    {activity.content && <p className="mt-0.5 whitespace-pre-wrap text-[#667085]">{activity.content}</p>}
                    <p className="mt-0.5 text-[10px] text-[#98a2b3]">{formatDateTime(activity.createdAt)}</p>
                  </li>
                ))}
                {!lead.activities?.length && <li className="text-xs text-[#98a2b3]">Sem movimentações ainda.</li>}
              </ol>
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
