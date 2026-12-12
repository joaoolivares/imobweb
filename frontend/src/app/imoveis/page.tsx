'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { useAuth } from '@/lib/authContext';
import { Role } from '@/lib/role';
import {
  PROPERTY_STATUS_LABELS,
  PROPERTY_STATUSES,
  PROPERTY_TRANSACTION_LABELS,
  PROPERTY_TYPE_LABELS,
  type PaginatedProperties,
  type PropertyData,
  type PropertyStatus,
} from '@/modules/properties/property.types';

const statusClasses: Record<PropertyStatus, string> = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700',
  RESERVED: 'bg-amber-50 text-amber-700',
  RENTED: 'bg-sky-50 text-sky-700',
  SOLD: 'bg-violet-50 text-violet-700',
  INACTIVE: 'bg-slate-100 text-slate-600',
};

const formatPrice = (price: number) => new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 2,
}).format(price / 100);

export default function PropertiesPage() {
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const [properties, setProperties] = useState<PropertyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PropertyStatus | ''>('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const canDelete = user?.role === Role.OWNER || user?.role === Role.ADMIN || user?.role === Role.MANAGER;

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const loadProperties = async () => {
      setLoading(true);
      setError(null);
      try {
        const query = new URLSearchParams({ page: String(page), limit: '20' });
        if (search.trim()) query.set('search', search.trim());
        if (status) query.set('status', status);
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/properties?${query}`);
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || 'Não foi possível carregar os imóveis.');
        const result = body as PaginatedProperties;
        if (!cancelled) {
          setProperties(result.data);
          setTotal(result.total);
          setTotalPages(result.totalPages);
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Erro ao carregar imóveis.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadProperties();
    return () => { cancelled = true; };
  }, [authFetch, page, search, status, user]);

  const removeProperty = async (property: PropertyData) => {
    if (!window.confirm(`Excluir o imóvel "${property.title}"? Esta ação não pode ser desfeita.`)) return;
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/properties/${property.id}`, { method: 'DELETE' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || 'Não foi possível excluir o imóvel.');
      const nextTotal = Math.max(0, total - 1);
      const nextTotalPages = Math.ceil(nextTotal / 20);
      setTotal(nextTotal);
      setTotalPages(nextTotalPages);
      if (properties.length === 1 && page > 1) {
        setPage(Math.max(1, nextTotalPages));
      } else {
        setProperties((current) => current.filter((item) => item.id !== property.id));
      }
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : 'Erro ao excluir imóvel.');
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1440px] space-y-5 pb-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#191c1e]">Imóveis</h1>
            <p className="mt-1 text-sm text-[#667085]">Cadastre e acompanhe os imóveis da sua imobiliária.</p>
          </div>
          <Button onClick={() => router.push('/imoveis/new')} className="gap-2 bg-[#1d4ed8] text-white hover:bg-[#1e40af]">
            <Plus className="size-4" /> Novo imóvel
          </Button>
        </div>

        <section className="grid gap-3 rounded-xl border border-[#e0e3e5] bg-white p-4 sm:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#778293]" />
            <Input aria-label="Buscar imóveis" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Buscar por título, endereço ou cidade" className="pl-9" />
          </div>
          <Select aria-label="Filtrar por status" value={status} onChange={(event) => { setStatus(event.target.value as PropertyStatus | ''); setPage(1); }}>
            <option value="">Todos os status</option>
            {PROPERTY_STATUSES.map((value) => <option key={value} value={value}>{PROPERTY_STATUS_LABELS[value]}</option>)}
          </Select>
        </section>

        {error && <div role="alert" className="rounded-lg border border-[#f0b8b5] bg-[#fff4f3] p-3 text-sm text-[#93000b]">{error}</div>}
        {loading ? (
          <div role="status" className="grid min-h-48 place-items-center text-sm text-[#59637b]">Carregando imóveis...</div>
        ) : properties.length === 0 ? (
          <div className="grid min-h-56 place-items-center rounded-xl border border-dashed border-[#cfd5dc] bg-white text-center">
            <div className="px-6">
              <Building2 className="mx-auto mb-3 size-8 text-[#9aa2ae]" />
              <p className="text-sm font-semibold text-[#343a46]">Nenhum imóvel encontrado</p>
              <p className="mt-1 text-xs text-[#667085]">Ajuste a busca ou cadastre o primeiro imóvel da imobiliária.</p>
              <Button onClick={() => router.push('/imoveis/new')} className="mt-4 bg-[#1d4ed8] text-white hover:bg-[#1e40af]">Cadastrar imóvel</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {properties.map((property) => (
                <article key={property.id} className="overflow-hidden rounded-xl border border-[#e0e3e5] bg-white shadow-sm">
                  <div className="flex min-h-32 items-center justify-center bg-[#eff4ff]">
                    {property.media?.[0]?.url ? (
                      <div
                        role="img"
                        aria-label={`Foto de capa: ${property.title}`}
                        className="min-h-48 w-full bg-cover bg-center"
                        style={{ backgroundImage: `url("${property.media[0].url}")` }}
                      />
                    ) : (
                      <Building2 className="size-12 text-[#6b8ed6]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate font-semibold text-[#191c1e]">{property.title}</h2>
                        <p className="mt-1 text-xs text-[#667085]">{PROPERTY_TYPE_LABELS[property.propertyType]} · {PROPERTY_TRANSACTION_LABELS[property.transactionType]}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClasses[property.status]}`}>{PROPERTY_STATUS_LABELS[property.status]}</span>
                    </div>
                    <p className="text-lg font-bold text-[#1d4ed8]">{formatPrice(property.price)}</p>
                    {(property.neighborhood || property.city || property.state) && (
                      <p className="flex items-center gap-1.5 text-xs text-[#667085]">
                        <MapPin className="size-3.5 shrink-0" />
                        {[property.neighborhood, property.city, property.state].filter(Boolean).join(', ')}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3 border-t border-[#edf0f3] pt-3 text-xs text-[#59637b]">
                      {property.areaM2 !== null && <span>{property.areaM2} m²</span>}
                      <span>{property.bedrooms} quartos</span>
                      <span>{property.bathrooms} banheiros</span>
                      <span>{property.parkingSpaces} vagas</span>
                    </div>
                    <div className="flex justify-end gap-2 border-t border-[#edf0f3] pt-3">
                      <Link href={`/imoveis/${property.id}/edit`} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#dfe3e8] px-3 text-xs font-semibold text-[#344054] hover:bg-[#f8fafc]">
                        <Pencil className="size-3.5" /> Editar
                      </Link>
                      {canDelete && (
                        <Button type="button" variant="outline" size="sm" onClick={() => void removeProperty(property)} className="gap-1.5 text-[#b42318]">
                          <Trash2 className="size-3.5" /> Excluir
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-[#667085]">
              <span>{total} imóveis · Página {page} de {totalPages}</span>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Anterior</Button>
                <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)}>Próxima</Button>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
