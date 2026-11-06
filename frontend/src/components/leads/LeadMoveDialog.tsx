'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { LoaderCircle } from 'lucide-react';
import { getStageLabel } from '@/lib/leads';
import type { Lead, LeadStatus, MoveExtras } from '@/lib/leads';

interface LeadMoveDialogProps {
  lead: Lead;
  target: LeadStatus;
  onCancel: () => void;
  onConfirm: (extras: MoveExtras) => Promise<void>;
}

const inputClass =
  'h-10 w-full rounded-lg border border-[#e0e3e5] bg-white px-3 text-xs text-[#191c1e] outline-none transition focus:border-[#dc2626] focus:ring-2 focus:ring-[#dc2626]/10';

function toLocalInputValue(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function LeadMoveDialog({ lead, target, onCancel, onConfirm }: LeadMoveDialogProps) {
  const [visitAt, setVisitAt] = useState(toLocalInputValue(lead.visitAt));
  const [amount, setAmount] = useState(lead.proposalAmount ? String(lead.proposalAmount / 100) : '');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const extras: MoveExtras = {};
    if (target === 'VISIT_SCHEDULED') extras.visitAt = new Date(visitAt).toISOString();
    if (target === 'PROPOSAL_SENT' && amount.trim()) {
      const parsed = Number(amount.replace(/\./g, '').replace(',', '.'));
      if (Number.isFinite(parsed) && parsed >= 0) extras.proposalAmount = Math.round(parsed * 100);
    }
    if (target === 'LOST') extras.lostReason = reason.trim();
    try {
      await onConfirm(extras);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="presentation" onClick={onCancel}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={`Mover para ${getStageLabel(target)}`}
        onSubmit={submit}
        onClick={event => event.stopPropagation()}
        className="w-full max-w-sm space-y-4 rounded-xl bg-white p-5 shadow-xl"
      >
        <div>
          <h2 className="[font-family:'Space_Grotesk',sans-serif] text-base font-bold text-[#191c1e]">
            Mover para {getStageLabel(target)}
          </h2>
          <p className="mt-0.5 text-xs text-[#667085]">{lead.name}</p>
        </div>

        {target === 'VISIT_SCHEDULED' && (
          <label className="grid gap-1.5 text-[11px] font-semibold text-[#343a46]">
            Data e hora da visita
            <input type="datetime-local" required value={visitAt} onChange={event => setVisitAt(event.target.value)} className={inputClass} />
          </label>
        )}
        {target === 'PROPOSAL_SENT' && (
          <label className="grid gap-1.5 text-[11px] font-semibold text-[#343a46]">
            Valor da proposta (R$, opcional)
            <input inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} placeholder="125000" className={inputClass} />
          </label>
        )}
        {target === 'LOST' && (
          <label className="grid gap-1.5 text-[11px] font-semibold text-[#343a46]">
            Motivo da perda
            <textarea required maxLength={500} rows={3} value={reason} onChange={event => setReason(event.target.value)} className={`${inputClass} h-auto py-2`} />
          </label>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="h-9 rounded-lg border border-[#e0e3e5] px-3 text-xs font-semibold text-[#343a46] hover:bg-[#f2f4f6]">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving || (target === 'LOST' && !reason.trim()) || (target === 'VISIT_SCHEDULED' && !visitAt)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#dc2626] px-4 text-xs font-bold text-white hover:bg-[#b70011] disabled:opacity-60"
          >
            {saving && <LoaderCircle className="size-3.5 animate-spin" />} Confirmar
          </button>
        </div>
      </form>
    </div>
  );
}
