'use client';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VehicleCard } from '@/components/vehicles/VehicleCard';
import { VehicleTable } from '@/components/vehicles/VehicleTable';
import { formatPrice } from '@/lib/utils';
import { VehicleStatus } from '@/modules/vehicles/vehicle-status.enum';
import { CarFront, FilterX, Grid2X2, List, Plus, Search, SlidersHorizontal } from 'lucide-react';

interface VehicleListItem {
  id: string;
  brand: string;
  model: string;
  version?: string | null;
  year: number;
  mileage: number;
  price: number;
  status: string;
  color?: string;
  fuelType?: string;
  transmission?: string;
  doors?: number | null;
  mediaUrls?: string[];
}

interface VehicleListResponse {
  data: VehicleListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function VeiculosPage() {
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const [vehicles, setVehicles] = useState<VehicleListItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(20);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | ''>('');
  const [brandFilter, setBrandFilter] = useState<string>('');
  const [modelFilter, setModelFilter] = useState<string>('');
  const [brandOptions, setBrandOptions] = useState<string[]>([]);
  const [modelOptions, setModelOptions] = useState<string[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [minPrice, setMinPrice] = useState<number | ''>('');
  const [maxPrice, setMaxPrice] = useState<number | ''>('');
  const [minMileage, setMinMileage] = useState<number | ''>('');
  const [maxMileage, setMaxMileage] = useState<number | ''>('');
  const [yearFilter, setYearFilter] = useState<number | ''>('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'price' | 'year' | 'mileage' | 'brand' | 'model'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const activeFilterCount = [search, statusFilter, brandFilter, modelFilter, yearFilter, minPrice, maxPrice, minMileage, maxMileage]
    .filter((value) => value !== '').length;

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const loadBrands = async () => {
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/brands`);
        if (!response.ok) throw new Error('Não foi possível carregar as marcas.');
        const data: string[] = await response.json();
        if (!cancelled) setBrandOptions(data);
      } catch (err) {
        if (!cancelled) setCatalogError(err instanceof Error ? err.message : 'Erro ao carregar marcas.');
      }
    };

    void loadBrands();
    return () => { cancelled = true; };
  }, [authFetch, user]);

  useEffect(() => {
    if (!user || !brandFilter) return;
    let cancelled = false;

    const loadModels = async () => {
      try {
        const response = await authFetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles/brands/${encodeURIComponent(brandFilter)}/models`
        );
        if (!response.ok) throw new Error('Não foi possível carregar os modelos.');
        const data: string[] = await response.json();
        if (!cancelled) setModelOptions(data);
      } catch (err) {
        if (!cancelled) {
          setModelOptions([]);
          setCatalogError(err instanceof Error ? err.message : 'Erro ao carregar modelos.');
        }
      }
    };

    void loadModels();
    return () => { cancelled = true; };
  }, [authFetch, brandFilter, user]);

  // Fetch vehicles based on filters
  useEffect(() => {
    if (!user) return;
    const fetchVehicles = async () => {
      try {
        const query: Record<string, string | number | undefined> = {
          page,
          limit,
          search: search || undefined,
          status: statusFilter || undefined,
          brand: brandFilter || undefined,
          model: modelFilter || undefined,
          minPrice: minPrice === '' ? undefined : Number(minPrice),
          maxPrice: maxPrice === '' ? undefined : Number(maxPrice),
          minMileage: minMileage === '' ? undefined : Number(minMileage),
          maxMileage: maxMileage === '' ? undefined : Number(maxMileage),
          year: yearFilter === '' ? undefined : Number(yearFilter),
          sortBy,
          sortOrder,
        };
        const searchParams = new URLSearchParams();
        Object.entries(query).forEach(([key, value]) => {
          if (value !== undefined) searchParams.set(key, String(value));
        });

        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/vehicles?${searchParams}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch vehicles');
        }

        const data = await response.json() as VehicleListResponse;
        setError(null);
        setVehicles(data.data);
        setPage(data.page);
        setLimit(data.limit);
        setTotalPages(data.totalPages);
        setTotal(data.total);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
  }, [user, authFetch, page, limit, search, statusFilter, brandFilter, modelFilter, minPrice, maxPrice, minMileage, maxMileage, yearFilter, sortBy, sortOrder]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setBrandFilter('');
    setModelFilter('');
    setModelOptions([]);
    setCatalogError(null);
    setMinPrice('');
    setMaxPrice('');
    setMinMileage('');
    setMaxMileage('');
    setYearFilter('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="grid min-h-64 place-items-center text-sm text-[#59637b]">Carregando veículos...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1680px] space-y-5 pb-8">
        {error && (
          <div role="alert" className="rounded-xl border border-[#f0b8b5] bg-[#fff4f3] p-4 text-sm text-[#93000b]">
            {error}
          </div>
        )}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">Veículos</h1>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              onClick={() => router.push('/veiculos/new')}
              className="gap-2 rounded-lg bg-[#dc2626] px-4 text-white hover:bg-[#b70011]"
            >
              <Plus className="size-4" />
              Novo Veículo
            </Button>
            <Button
              variant="secondary"
              onClick={handleResetFilters}
              className="gap-2 rounded-lg border border-[#e0e3e5] bg-white text-[#343a46] hover:bg-[#f1f3f5]"
            >
              <FilterX className="size-4 text-[#59637b]" />
              Limpar Filtros
            </Button>
            <div className="inline-flex items-center rounded-lg bg-[#e9edf1] p-1" role="group" aria-label="Modo de visualização">
              <Button type="button" variant={viewMode === 'cards' ? 'primary' : 'ghost'} onClick={() => setViewMode('cards')} aria-pressed={viewMode === 'cards'} className={`h-9 gap-1.5 rounded-md px-3 text-xs ${viewMode === 'cards' ? 'bg-[#dc2626] text-white' : 'text-[#59637b]'}`}>
                <Grid2X2 className="size-4" /> Cartões
              </Button>
              <Button type="button" variant={viewMode === 'table' ? 'primary' : 'ghost'} onClick={() => setViewMode('table')} aria-pressed={viewMode === 'table'} className={`h-9 gap-1.5 rounded-md px-3 text-xs ${viewMode === 'table' ? 'bg-[#dc2626] text-white' : 'text-[#59637b]'}`}>
                <List className="size-4" /> Tabela
              </Button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <section className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">
              <SlidersHorizontal className="size-4 text-[#b70011]" /> Filtros
            </h2>
            <span className="text-[11px] text-[#667085]">{activeFilterCount} parâmetros preenchidos</span>
          </div>
          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="search" className="text-[11px] font-semibold text-[#59637b]">Busca</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#778293]" />
                <Input id="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Marca, modelo, descrição..." className="h-10 rounded-lg border-0 bg-[#f0f2f5] pl-9 text-sm focus-visible:bg-white" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status" className="text-[11px] font-semibold text-[#59637b]">Status</Label>
              <Select id="status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as VehicleStatus); setPage(1); }} className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white">
                <option value="">Todos</option>
                {Object.values(VehicleStatus).map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand" className="text-[11px] font-semibold text-[#59637b]">Marca</Label>
              <Select
                id="brand"
                value={brandFilter}
                onChange={(event) => {
                  setBrandFilter(event.target.value);
                  setModelFilter('');
                  setModelOptions([]);
                  setCatalogError(null);
                  setPage(1);
                }}
                disabled={brandOptions.length === 0}
                className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white"
              >
                <option value="">{brandOptions.length ? 'Todas as marcas' : 'Carregando marcas...'}</option>
                {brandOptions.map((brand) => <option key={brand} value={brand}>{brand}</option>)}
              </Select>
              {catalogError && <p role="alert" className="text-[11px] text-[#93000b]">{catalogError}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="model" className="text-[11px] font-semibold text-[#59637b]">Modelo</Label>
              <Select
                id="model"
                value={modelFilter}
                onChange={(event) => { setModelFilter(event.target.value); setPage(1); }}
                disabled={!brandFilter || modelOptions.length === 0}
                className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white"
              >
                <option value="">{!brandFilter ? 'Selecione uma marca primeiro' : 'Todos os modelos'}</option>
                {modelOptions.map((model) => <option key={model} value={model}>{model}</option>)}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="year" className="text-[11px] font-semibold text-[#59637b]">Ano</Label>
              <Input id="year" type="number" value={yearFilter === '' ? '' : yearFilter} onChange={(e) => { setYearFilter(e.target.value === '' ? '' : Number(e.target.value)); setPage(1); }} min={1886} max={new Date().getFullYear() + 2} placeholder="Ex: 2020" className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="minPrice" className="text-[11px] font-semibold text-[#59637b]">Preço mín. (R$)</Label>
              <Input id="minPrice" type="text" value={minPrice === '' ? '' : formatPrice(Number(minPrice))} onChange={(e) => { const val = e.target.value.replace(/[^\d,]/g, '').replace(',', '.'); setMinPrice(val === '' ? '' : Number(val)); setPage(1); }} placeholder="0,00" className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxPrice" className="text-[11px] font-semibold text-[#59637b]">Preço máx. (R$)</Label>
              <Input id="maxPrice" type="text" value={maxPrice === '' ? '' : formatPrice(Number(maxPrice))} onChange={(e) => { const val = e.target.value.replace(/[^\d,]/g, '').replace(',', '.'); setMaxPrice(val === '' ? '' : Number(val)); setPage(1); }} placeholder="0,00" className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="minMileage" className="text-[11px] font-semibold text-[#59637b]">KM mín.</Label>
              <Input id="minMileage" type="number" value={minMileage === '' ? '' : minMileage} onChange={(e) => { setMinMileage(e.target.value === '' ? '' : Number(e.target.value)); setPage(1); }} min={0} placeholder="0" className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxMileage" className="text-[11px] font-semibold text-[#59637b]">KM máx.</Label>
              <Input id="maxMileage" type="number" value={maxMileage === '' ? '' : maxMileage} onChange={(e) => { setMaxMileage(e.target.value === '' ? '' : Number(e.target.value)); setPage(1); }} min={0} placeholder="0" className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" />
            </div>
          </div>
        </section>

        <div className="flex flex-col justify-between gap-3 px-1 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#667085]">Ordenar por:</span>
            <Select value={sortBy} onChange={(e) => { setSortBy(e.target.value as typeof sortBy); setPage(1); }} className="h-9 w-40 rounded-lg border-0 bg-white text-xs shadow-sm">
              <option value="createdAt">Data de cadastro</option>
              <option value="price">Preço</option>
              <option value="year">Ano</option>
              <option value="mileage">Quilometragem</option>
              <option value="brand">Marca</option>
              <option value="model">Modelo</option>
            </Select>
            <Select value={sortOrder} onChange={(e) => { setSortOrder(e.target.value as typeof sortOrder); setPage(1); }} className="h-9 w-36 rounded-lg border-0 bg-white text-xs shadow-sm">
              <option value="desc">Decrescente</option>
              <option value="asc">Crescente</option>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-3 text-xs text-[#667085] sm:justify-end">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Exibindo <strong className="text-[#191c1e]">{total === 0 ? 0 : (page - 1) * limit + 1}-{Math.min(page * limit, total)}</strong> de <strong className="text-[#191c1e]">{total}</strong> veículos
            </span>
            <label className="flex items-center gap-2 whitespace-nowrap">
              <span>Por página</span>
              <Select
                aria-label="Veículos por página"
                value={String(limit)}
                onChange={(event) => {
                  setLimit(Number(event.target.value));
                  setPage(1);
                }}
                className="h-8 w-20 rounded-lg border-0 bg-white text-xs shadow-sm"
              >
                <option value="20">20</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </Select>
            </label>
            <span className="whitespace-nowrap">Página {total === 0 ? 0 : page} de {totalPages}</span>
            <div className="flex gap-1">
              <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => Math.max(current - 1, 1))} className="h-8 rounded-lg border border-[#e0e3e5] bg-white px-3 text-xs">Anterior</Button>
              <Button type="button" variant="secondary" disabled={totalPages === 0 || page >= totalPages} onClick={() => setPage((current) => Math.min(current + 1, totalPages))} className="h-8 rounded-lg border border-[#e0e3e5] bg-white px-3 text-xs">Próxima</Button>
            </div>
          </div>
        </div>

        {vehicles.length === 0 ? (
          <div className="grid min-h-48 place-items-center rounded-xl border border-dashed border-[#cfd5dc] bg-white text-center">
            <div><CarFront className="mx-auto mb-2 size-7 text-[#9aa2ae]" /><p className="text-sm font-medium text-[#343a46]">Nenhum veículo encontrado</p><p className="mt-1 text-xs text-[#667085]">Altere os filtros ou cadastre um novo veículo.</p></div>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {vehicles.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} />)}
          </div>
        ) : (
          <section className="overflow-hidden rounded-xl border border-[#e0e3e5] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <VehicleTable vehicles={vehicles} onSelect={(id) => router.push(`/veiculos/${id}`)} />
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}