export type LeadStatus =
  | 'NEW'
  | 'FIRST_CONTACT'
  | 'NEGOTIATING'
  | 'VISIT_SCHEDULED'
  | 'PROPOSAL_SENT'
  | 'WON'
  | 'LOST';

export interface LeadVehicle {
  brand: string;
  model: string;
  year: number;
  price: number;
}

export interface LeadProperty {
  title: string;
  propertyType: string;
  transactionType: string;
  status: string;
  price: number;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
}

export interface LeadActivity {
  id: string;
  type: 'STATUS_CHANGE' | 'NOTE';
  fromStatus: LeadStatus | null;
  toStatus: LeadStatus | null;
  content: string | null;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  status: LeadStatus;
  needsAction: boolean;
  createdAt: string;
  source?: string;
  vehicleId?: string | null;
  vehicle?: LeadVehicle | null;
  propertyId?: string | null;
  property?: LeadProperty | null;
  visitAt?: string | null;
  proposalAmount?: number | null;
  lostReason?: string | null;
  activities?: LeadActivity[];
}

export interface LeadStage {
  value: LeadStatus;
  label: string;
  dot: string;
  badge: string;
}

export const LEAD_STAGES: LeadStage[] = [
  { value: 'NEW', label: 'Novo lead', dot: 'bg-blue-500', badge: 'bg-blue-50 text-blue-800' },
  { value: 'FIRST_CONTACT', label: 'Primeiro contato', dot: 'bg-amber-500', badge: 'bg-amber-50 text-amber-800' },
  { value: 'NEGOTIATING', label: 'Em negociação', dot: 'bg-cyan-500', badge: 'bg-cyan-50 text-cyan-800' },
  { value: 'VISIT_SCHEDULED', label: 'Visita agendada', dot: 'bg-indigo-500', badge: 'bg-indigo-50 text-indigo-800' },
  { value: 'PROPOSAL_SENT', label: 'Proposta enviada', dot: 'bg-violet-500', badge: 'bg-violet-50 text-violet-800' },
  { value: 'WON', label: 'Venda realizada', dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-800' },
  { value: 'LOST', label: 'Perdido', dot: 'bg-slate-400', badge: 'bg-[#eceef0] text-[#667085]' },
];

export const CLOSED_STATUSES: LeadStatus[] = ['WON', 'LOST'];

export function getStageLabel(status: LeadStatus) {
  return LEAD_STAGES.find(stage => stage.value === status)?.label ?? status;
}

export function getStage(status: LeadStatus) {
  return LEAD_STAGES.find(stage => stage.value === status) ?? LEAD_STAGES[0];
}

export function formatCurrency(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(value: string) {
  return new Date(value).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function maskPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 6) return `(${digits.slice(0, 2)})${digits.slice(2)}`;
  return `(${digits.slice(0, 2)})${digits.slice(2, digits.length - 4)}-${digits.slice(-4)}`;
}

export function maskEmail(value: string) {
  return value.replace(/\s/g, '').toLowerCase().slice(0, 254);
}

export function whatsappUrl(phone: string) {
  const digits = phone.replace(/\D/g, '');
  const withCountry = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${withCountry}`;
}

export interface MoveExtras {
  visitAt?: string;
  proposalAmount?: number;
  lostReason?: string;
}

// Moves into these stages need extra data before the request can be sent.
export function stageNeedsDetails(lead: Lead, target: LeadStatus) {
  if (lead.status === target) return false;
  return target === 'VISIT_SCHEDULED' || target === 'LOST' || target === 'PROPOSAL_SENT';
}
