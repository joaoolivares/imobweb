'use client';

import { useState } from 'react';
import type { DragEvent } from 'react';
import { Building2, CalendarDays, CarFront, Clock3 } from 'lucide-react';
import { LEAD_STAGES, formatCurrency, formatDateTime } from '@/lib/leads';
import type { Lead, LeadStatus } from '@/lib/leads';

interface LeadKanbanBoardProps {
  leads: Lead[];
  busyLeadId: string | null;
  onMove: (lead: Lead, status: LeadStatus, index: number) => void;
  onOpen: (lead: Lead) => void;
}

interface DropTarget {
  status: LeadStatus;
  index: number;
}

export default function LeadKanbanBoard({ leads, busyLeadId, onMove, onOpen }: LeadKanbanBoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  const handleDragOver = (event: DragEvent<HTMLDivElement>, status: LeadStatus) => {
    if (!draggingId) return;
    event.preventDefault();
    const cards = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-lead-id]'))
      .filter(card => card.dataset.leadId !== draggingId);
    const index = cards.filter(card => {
      const rect = card.getBoundingClientRect();
      return event.clientY > rect.top + rect.height / 2;
    }).length;
    setDropTarget(current => (current?.status === status && current.index === index ? current : { status, index }));
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, status: LeadStatus) => {
    event.preventDefault();
    const lead = leads.find(item => item.id === draggingId);
    const target = dropTarget?.status === status ? dropTarget : { status, index: 0 };
    setDraggingId(null);
    setDropTarget(null);
    if (lead) onMove(lead, status, target.index);
  };

  return (
    <div className="flex gap-3 overflow-x-auto p-4" aria-label="Pipeline de leads">
      {LEAD_STAGES.map(stage => {
        const columnLeads = leads.filter(lead => lead.status === stage.value);
        const total = columnLeads.reduce((sum, lead) => sum + (lead.proposalAmount ?? 0), 0);
        const visible = columnLeads.filter(lead => lead.id !== draggingId);
        const isTarget = dropTarget?.status === stage.value;

        return (
          <section
            key={stage.value}
            aria-label={stage.label}
            className={`flex w-72 shrink-0 flex-col rounded-xl border bg-[#f7f9fb] ${isTarget ? 'border-[#dc2626]/50' : 'border-[#e0e3e5]'}`}
          >
            <header className="flex items-center justify-between gap-2 px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className={`size-2 shrink-0 rounded-full ${stage.dot}`} />
                <h3 className="truncate text-xs font-bold text-[#191c1e]">{stage.label}</h3>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#59637b]">{columnLeads.length}</span>
              </div>
              {total > 0 && <span className="text-[10px] font-semibold text-[#667085]">{formatCurrency(total)}</span>}
            </header>

            <div
              className="flex min-h-24 flex-1 flex-col gap-2 px-2 pb-2"
              onDragOver={event => handleDragOver(event, stage.value)}
              onDrop={event => handleDrop(event, stage.value)}
            >
              {visible.map((lead, position) => (
                <div key={lead.id} className="flex flex-col gap-2">
                  {isTarget && dropTarget.index === position && <div className="h-1 rounded bg-[#dc2626]/60" />}
                  <article
                    data-lead-id={lead.id}
                    draggable={busyLeadId !== lead.id}
                    onDragStart={event => {
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', lead.id);
                      setDraggingId(lead.id);
                    }}
                    onDragEnd={() => { setDraggingId(null); setDropTarget(null); }}
                    className={`cursor-grab rounded-lg border border-[#e0e3e5] bg-white p-3 shadow-sm transition ${busyLeadId === lead.id ? 'opacity-60' : 'hover:shadow-md'}`}
                  >
                    <button type="button" onClick={() => onOpen(lead)} className="block w-full text-left">
                      <span className="flex items-start justify-between gap-2">
                        <span className="truncate text-xs font-bold text-[#191c1e]">{lead.name}</span>
                        {lead.needsAction && <span title="Precisa de ação" className="mt-0.5 shrink-0 text-rose-600"><Clock3 className="size-3.5" /></span>}
                      </span>
                      {lead.property && (
                        <span className="mt-1 flex items-center gap-1 text-[10px] text-[#667085]">
                          <Building2 className="size-3" /> {lead.property.title}
                        </span>
                      )}
                      {!lead.property && lead.vehicle && (
                        <span className="mt-1 flex items-center gap-1 text-[10px] text-[#667085]">
                          <CarFront className="size-3" /> {lead.vehicle.brand} {lead.vehicle.model} {lead.vehicle.year}
                        </span>
                      )}
                      {lead.visitAt && lead.status === 'VISIT_SCHEDULED' && (
                        <span className="mt-1 flex items-center gap-1 text-[10px] text-indigo-700">
                          <CalendarDays className="size-3" /> {formatDateTime(lead.visitAt)}
                        </span>
                      )}
                      {lead.proposalAmount != null && lead.proposalAmount > 0 && (
                        <span className="mt-1 block text-[10px] font-semibold text-violet-700">{formatCurrency(lead.proposalAmount)}</span>
                      )}
                      {lead.source && <span className="mt-1 block text-[9px] text-[#98a2b3]">{lead.source}</span>}
                    </button>
                    <select
                      aria-label={`Mover ${lead.name} para`}
                      value={lead.status}
                      disabled={busyLeadId === lead.id}
                      onChange={event => onMove(lead, event.target.value as LeadStatus, 0)}
                      className="mt-2 h-7 w-full rounded-md border border-[#e0e3e5] bg-white px-1.5 text-[10px] font-semibold text-[#343a46] outline-none"
                    >
                      {LEAD_STAGES.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </article>
                </div>
              ))}
              {isTarget && dropTarget.index >= visible.length && <div className="h-1 rounded bg-[#dc2626]/60" />}
              {!columnLeads.length && !isTarget && <p className="py-4 text-center text-[11px] text-[#98a2b3]">Nenhum lead</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
