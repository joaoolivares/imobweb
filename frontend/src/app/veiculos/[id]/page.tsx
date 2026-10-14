'use client';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { useRouter, useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/utils';
import { Role } from '@/lib/role';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  CarFront,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  Fuel,
  Gauge,
  ImagePlus,
  MessageCircle,
  MoreVertical,
  Palette,
  Pencil,
  Printer,
  QrCode,
  Settings2,
  Trash2,
  TrendingUp,
} from 'lucide-react';

interface VehicleDetails {
  id: string;
  publicSlug?: string;
  brand: string;
  model: string;
  version?: string | null;
  year: number;
  modelYear?: number | null;
  mileage: number;
  price: number;
  status: string;
  color?: string | null;
  fuelType?: string | null;
  transmission?: string | null;
  engine?: string | null;
  doors?: number | null;
  description?: string | null;
  licensePlate?: string | null;
  renavam?: string | null;
  chassis?: string | null;
  createdAt?: string | Date | null;
  mediaUrls?: string[];
  photos?: Array<string | { url?: string }>;
}

interface VehicleMediaItem {
  id: string;
  url: string;
  position: number;
}

export default function VehicleDetailPage() {
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const { id: vehicleId } = useParams<{ id: string }>();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [vehicle, setVehicle] = useState<VehicleDetails | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [proposalCopied, setProposalCopied] = useState(false);

  useEffect(() => {
    if (!vehicleId || !user) return;

    const fetchVehicle = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/${vehicleId}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch vehicle');
        }

        const data = await response.json() as VehicleDetails;
        const mediaResponse = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/${vehicleId}/media`);
        const media = mediaResponse.ok ? await mediaResponse.json() as VehicleMediaItem[] : [];
        setVehicle({
          ...data,
          mediaUrls: media.length ? media.map(item => item.url) : data.mediaUrls ?? [],
        });
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
      } finally {
        setLoading(false);
      }
    };

    fetchVehicle();
  }, [user, authFetch, vehicleId]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">Carregando veículo...</div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="p-4 bg-destructive/10 text-destructive border border-destructive rounded-md">
          <p>{error}</p>
        </div>
      </DashboardLayout>
    );
  }

  if (!vehicle) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">Veículo não encontrado.</div>
      </DashboardLayout>
    );
  }

  const statusLabels: Record<string, string> = {
    AVAILABLE: 'Disponível',
    PREPARING: 'Em preparação',
    RESERVED: 'Reservado',
    SOLD: 'Vendido',
    INACTIVE: 'Inativo',
  };
  const statusBadges: Record<string, string> = {
    AVAILABLE: 'bg-green-100 text-green-800',
    PREPARING: 'bg-blue-100 text-blue-800',
    RESERVED: 'bg-yellow-100 text-yellow-800',
    SOLD: 'bg-gray-100 text-gray-800',
    INACTIVE: 'bg-red-100 text-red-800',
  };
  const statusBadge = statusBadges[vehicle.status] ?? 'bg-gray-100 text-gray-800';
  const mediaUrls: string[] = Array.isArray(vehicle.mediaUrls)
    ? vehicle.mediaUrls
    : Array.isArray(vehicle.photos)
      ? vehicle.photos.map((photo: string | { url?: string }) => typeof photo === 'string' ? photo : photo.url).filter((url): url is string => Boolean(url))
      : [];
  const photoUrls = mediaUrls.map(url => /^https?:\/\//.test(url)
    ? url
    : `${process.env.NEXT_PUBLIC_API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`);
  const activePhoto = photoUrls[activePhotoIndex];
  const canManageVehicle = user && [Role.OWNER, Role.ADMIN, Role.MANAGER].includes(user.role);
  const mockMarketPrice = Math.round(vehicle.price / 1.035);
  const mockMarketPremium = vehicle.price > 0
    ? (((vehicle.price - mockMarketPrice) / mockMarketPrice) * 100).toFixed(1)
    : '0.0';
  const mockWeeklyLeads = 24;

  const handleEdit = () => {
    router.push(`/veiculos/${vehicleId}/edit`);
  };

  const handleDelete = async () => {
    if (!window.confirm('Tem certeza que deseja excluir este veículo? Esta ação não pode ser desfeita.')) {
      return;
    }
    setLoading(true);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/${vehicleId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete vehicle');
      }

      router.push('/veiculos');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setLoading(false);
    }
  };

  const handleViewQRCode = () => {
    router.push(`/qrcode/vehicle/${vehicleId}`);
  };

  const handlePrint = () => window.print();

  const handlePrepareProposal = async () => {
    const proposalSummary = [
      `${vehicle.brand} ${vehicle.model} ${vehicle.version ?? ''}`.trim(),
      `Ano: ${vehicle.year}/${vehicle.modelYear ?? vehicle.year}`,
      `Quilometragem: ${Number(vehicle.mileage).toLocaleString('pt-BR')} km`,
      `Preço anunciado: ${formatPrice(vehicle.price)}`,
      `Referência: ${window.location.origin}/veiculos/public/${vehicle.publicSlug ?? vehicleId}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(proposalSummary);
      setProposalCopied(true);
    } catch {
      setProposalCopied(false);
    }
  };

  const handleShareWhatsApp = () => {
    const publicUrl = `${window.location.origin}/veiculos/public/${vehicle.publicSlug ?? vehicleId}`;
    const message = `${vehicle.brand} ${vehicle.model} ${vehicle.version ?? ''} - ${formatPrice(vehicle.price)}\n${publicUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  const movePhoto = (direction: -1 | 1) => {
    setActivePhotoIndex(index => (index + direction + photoUrls.length) % photoUrls.length);
  };

  const specifications = [
    { label: 'Marca', value: vehicle.brand, icon: CarFront },
    { label: 'Modelo', value: vehicle.model, icon: CarFront },
    { label: 'Versão', value: vehicle.version || 'Não informada', icon: Settings2 },
    { label: 'Ano de fabricação', value: vehicle.year, icon: CalendarDays },
    { label: 'Ano do modelo', value: vehicle.modelYear || vehicle.year, icon: CalendarDays },
    { label: 'Quilometragem', value: `${Number(vehicle.mileage ?? 0).toLocaleString('pt-BR')} km`, icon: Gauge },
    { label: 'Combustível', value: vehicle.fuelType || 'Não informado', icon: Fuel },
    { label: 'Transmissão', value: vehicle.transmission || 'Não informada', icon: Settings2 },
    { label: 'Motor', value: vehicle.engine || 'Não informado', icon: Settings2 },
    { label: 'Portas', value: vehicle.doors ?? 'Não informado', icon: ClipboardList },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1440px] space-y-6 pb-8">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase text-[#667085]">
              <Link href="/veiculos" className="inline-flex items-center gap-1.5 transition hover:text-[#b70011]">
                <ArrowLeft className="size-3.5" /> Estoque de veículos
              </Link>
              <span className="text-[#c5cbd3]">/</span>
              <span className="text-[#b70011]">Detalhes do veículo</span>
            </nav>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="[font-family:'Space_Grotesk',sans-serif] text-2xl font-bold text-[#191c1e] sm:text-3xl">
                {vehicle.brand} {vehicle.model}
              </h1>
              <span className="rounded-full bg-[#eceef0] px-2.5 py-1 text-xs font-semibold text-[#475467]">
                {vehicle.year}{vehicle.modelYear ? ` / ${vehicle.modelYear}` : ''}
              </span>
              <span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-bold ${statusBadge}`}>
                <span className="size-1.5 rounded-full bg-current" />
                {statusLabels[vehicle.status] ?? vehicle.status}
              </span>
            </div>
            {vehicle.version && <p className="mt-1 text-sm text-[#667085]">{vehicle.version}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={handlePrint} className="gap-2 border border-[#e0e3e5] bg-white text-[#343a46] hover:bg-[#f2f4f6]">
              <Printer className="size-4" /> Imprimir ficha
            </Button>
            {canManageVehicle && (
              <>
                <Button variant="primary" onClick={handleEdit} className="gap-2 bg-[#b70011] text-white hover:bg-[#99000e]">
                  <Pencil className="size-4" /> Editar veículo
                </Button>
              </>
            )}
            <details className="group relative">
              <summary aria-label="Mais ações do veículo" className="grid size-10 list-none cursor-pointer place-items-center rounded-md border border-[#e0e3e5] bg-white text-[#59637b] transition hover:bg-[#f2f4f6] [&::-webkit-details-marker]:hidden">
                <MoreVertical className="size-5" />
              </summary>
              <div className="absolute right-0 top-12 z-20 grid min-w-48 gap-1 rounded-lg border border-[#e0e3e5] bg-white p-1.5 shadow-lg">
                {canManageVehicle && (
                  <button type="button" onClick={handleViewQRCode} className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[#343a46] hover:bg-[#f2f4f6]">
                    <QrCode className="size-4" /> Abrir QR Code
                  </button>
                )}
                {(user?.role === Role.OWNER || user?.role === Role.ADMIN) && (
                  <button type="button" onClick={handleDelete} className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[#ba1a1a] hover:bg-[#fff1f0]">
                    <Trash2 className="size-4" /> Excluir veículo
                  </button>
                )}
              </div>
            </details>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-5 xl:col-span-7">
            <section aria-label="Galeria de fotos do veículo" className="overflow-hidden rounded-xl border border-[#e0e3e5] bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-4">
              <div className="group relative aspect-[16/10] overflow-hidden rounded-lg bg-[#e6e8ea]">
                {activePhoto ? (
                  <div
                    role="img"
                    aria-label={`${vehicle.brand} ${vehicle.model} - foto ${activePhotoIndex + 1}`}
                    className="size-full bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.02]"
                    style={{ backgroundImage: `url("${activePhoto}")` }}
                  />
                ) : (
                  <div className="grid size-full place-items-center text-[#98a2b3]">
                    <div className="flex flex-col items-center gap-2">
                      <ImagePlus className="size-10" />
                      <span className="text-sm font-medium">Nenhuma foto cadastrada</span>
                    </div>
                  </div>
                )}
                {activePhoto && (
                  <>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
                    <div className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      {activePhotoIndex + 1} / {photoUrls.length} fotos
                    </div>
                    {photoUrls.length > 1 && (
                      <>
                        <button type="button" onClick={() => movePhoto(-1)} aria-label="Foto anterior" className="absolute left-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#191c1e] shadow transition hover:bg-white">
                          <ChevronLeft className="size-5" />
                        </button>
                        <button type="button" onClick={() => movePhoto(1)} aria-label="Próxima foto" className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#191c1e] shadow transition hover:bg-white">
                          <ChevronRight className="size-5" />
                        </button>
                      </>
                    )}
                    <span className="absolute bottom-3 left-3 rounded bg-black/45 px-2.5 py-1 text-xs font-medium text-white">{vehicle.color || 'Cor não informada'}</span>
                  </>
                )}
              </div>
              {photoUrls.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {photoUrls.slice(0, 10).map((url, index) => (
                    <button
                      key={`${url}-${index}`}
                      type="button"
                      aria-label={`Exibir foto ${index + 1}`}
                      aria-pressed={activePhotoIndex === index}
                      onClick={() => setActivePhotoIndex(index)}
                      className={`aspect-[16/10] overflow-hidden rounded-md border-2 bg-cover bg-center transition ${activePhotoIndex === index ? 'border-[#b70011]' : 'border-transparent opacity-75 hover:opacity-100'}`}
                      style={{ backgroundImage: `url("${url}")` }}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg bg-[#f7f9fb] p-4 sm:p-5">
                <div>
                  <p className="text-[11px] font-bold uppercase text-[#667085]">Preço anunciado</p>
                  <p className="mt-1 [font-family:'Space_Grotesk',sans-serif] text-3xl font-bold tabular-nums text-[#b70011] sm:text-4xl">
                    {formatPrice(vehicle.price)}
                  </p>
                </div>
                <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${statusBadge}`}>
                  <span className="size-1.5 rounded-full bg-current" /> {statusLabels[vehicle.status] ?? vehicle.status}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ['Placa', vehicle.licensePlate],
                  ['Renavam', vehicle.renavam],
                  ['Chassi', vehicle.chassis],
                  ['Cadastro', vehicle.createdAt ? new Date(vehicle.createdAt).toLocaleDateString('pt-BR') : null],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0 rounded-md bg-[#f2f4f6] p-3">
                    <p className="text-[10px] font-bold uppercase text-[#667085]">{label}</p>
                    <p className="mt-1 truncate text-sm font-semibold text-[#343a46]">{value || 'Não informado'}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5">
                <h2 className="text-[11px] font-bold uppercase text-[#667085]">Descrição do veículo</h2>
                <p className="mt-2 whitespace-pre-line rounded-lg bg-[#f7f9fb] p-4 text-sm leading-6 text-[#475467]">
                  {vehicle.description || 'Nenhuma descrição cadastrada.'}
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-3 rounded-lg bg-gradient-to-r from-[#f2f4f6] to-[#e6e8ea] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#b70011]/10 text-[#b70011]"><TrendingUp className="size-5" /></span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[10px] font-bold uppercase text-[#667085]">Referência de mercado (FIPE)</p>
                      <span className="rounded bg-white px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#667085]">Demonstração</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#191c1e]">
                      {formatPrice(mockMarketPrice)} <span className="font-medium text-emerald-700">({mockMarketPremium}% acima)</span>
                    </p>
                  </div>
                </div>
                <Button variant="secondary" disabled title="Consulta FIPE será integrada posteriormente" className="shrink-0 gap-2 border border-[#e0e3e5] bg-white text-xs text-[#343a46]">
                  <TrendingUp className="size-3.5" /> Histórico FIPE
                </Button>
              </div>
            </section>
          </div>

          <div className="flex min-w-0 flex-col gap-5 xl:col-span-5">
            <section className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
              <div className="mb-3 flex items-center justify-between border-b border-[#eef0f2] pb-3">
                <h2 className="flex items-center gap-2 [font-family:'Space_Grotesk',sans-serif] text-lg font-semibold text-[#191c1e]">
                  <span className="h-5 w-1 rounded-full bg-[#b70011]" /> Ficha técnica
                </h2>
                <span className="text-[10px] font-bold uppercase text-[#667085]">Veículo</span>
              </div>
              <dl className="divide-y divide-[#f0f1f3]">
                {specifications.map(({ label, value, icon: Icon }) => (
                  <div key={label} className="flex min-h-11 items-center justify-between gap-4 py-2.5">
                    <dt className="flex items-center gap-2.5 text-sm text-[#667085]">
                      <Icon className="size-4 shrink-0 text-[#51596f]" /> {label}
                    </dt>
                    <dd className="text-right text-sm font-semibold text-[#191c1e]">{value}</dd>
                  </div>
                ))}
                <div className="flex min-h-11 items-center justify-between gap-4 py-2.5">
                  <dt className="flex items-center gap-2.5 text-sm text-[#667085]"><Palette className="size-4 text-[#51596f]" /> Cor</dt>
                  <dd className="flex items-center gap-2 text-right text-sm font-semibold text-[#191c1e]">
                    <span className="size-3 rounded-full border border-black/10 bg-[#98a2b3]" /> {vehicle.color || 'Não informada'}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="[font-family:'Space_Grotesk',sans-serif] text-lg font-semibold text-[#191c1e]">Gestão de vendas</h2>
                <span className="size-2.5 rounded-full bg-[#b70011]" />
              </div>
              <p className="mt-2 text-sm leading-6 text-[#667085]">
                Prepare uma proposta ou compartilhe a ficha do veículo nos canais de atendimento.
              </p>
              <div className="mt-4 grid gap-2">
                <Button variant="primary" onClick={handlePrepareProposal} className="w-full justify-center gap-2 bg-[#b70011] text-white hover:bg-[#99000e]">
                  {proposalCopied ? <Check className="size-4" /> : <FileText className="size-4" />}
                  {proposalCopied ? 'Dados copiados para a proposta' : 'Gerar proposta comercial'}
                </Button>
                <Button variant="secondary" onClick={handleShareWhatsApp} className="w-full justify-center gap-2 border border-[#e0e3e5] bg-[#f2f4f6] text-[#343a46] hover:bg-[#e6e8ea]">
                  <MessageCircle className="size-4 text-emerald-700" /> Compartilhar via WhatsApp
                </Button>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#eef0f2] pt-3 text-[11px] text-[#667085]">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-3.5 text-emerald-700" /> Sincronizado no portal Web <span className="font-bold uppercase">(demo)</span></span>
                <span>Ref. #{vehicle.id.slice(0, 8).toUpperCase()}</span>
              </div>
            </section>

            <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e0e3e5] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#f2f4f6] text-[#b70011]"><Activity className="size-5" /></span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[10px] font-bold uppercase text-[#667085]">Interesse no estoque</p>
                    <span className="rounded bg-[#f2f4f6] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#667085]">Demonstração</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#191c1e]">{mockWeeklyLeads} leads esta semana</p>
                </div>
              </div>
              <Button variant="ghost" disabled title="Painel de leads será integrado posteriormente" className="gap-1 text-xs text-[#b70011]">
                Ver leads <TrendingUp className="size-3.5" />
              </Button>
            </section>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}