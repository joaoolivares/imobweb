'use client';

import { useEffect, useState } from 'react';
import { Select } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/authContext';
import { fetchFipeOptions, fetchFipePrice, matchingFipeBrands, matchingFipeModels, type FipeOption } from '@/lib/fipe';
import { formatPrice } from '@/lib/utils';

export type FipeReference = { brandCode: string; modelCode: string; yearCode: string };

export function VehicleFipeFields({ vehicleBrand, vehicleModel, modelYear, onChange, onLoadingChange }: {
  vehicleBrand: string;
  vehicleModel: string;
  modelYear: number;
  onChange: (value: FipeReference | null) => void;
  onLoadingChange: (value: boolean) => void;
}) {
  const { fetch: authFetch } = useAuth();
  const baseUrl = process.env.NEXT_PUBLIC_BFF_BASE_URL || 'http://localhost:3002';
  const [brands, setBrands] = useState<FipeOption[]>([]);
  const [models, setModels] = useState<FipeOption[]>([]);
  const [years, setYears] = useState<FipeOption[]>([]);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [price, setPrice] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchFipeOptions(authFetch, `${baseUrl}/fipe/cars/brands`)
      .then(data => { if (active) setBrands(data); })
      .catch(() => { if (active) setError('Não foi possível carregar as marcas FIPE.'); })
      .finally(() => { if (active) { setLoading(false); onLoadingChange(false); } });
    return () => { active = false; };
  }, [authFetch, baseUrl, onLoadingChange]);

  useEffect(() => {
    if (!brand) return;
    let active = true;
    fetchFipeOptions(authFetch, `${baseUrl}/fipe/cars/brands/${encodeURIComponent(brand)}/models`)
      .then(data => { if (active) setModels(data); })
      .catch(() => { if (active) setError('Não foi possível carregar os modelos FIPE.'); })
      .finally(() => { if (active) { setLoading(false); onLoadingChange(false); } });
    return () => { active = false; };
  }, [authFetch, baseUrl, brand, onLoadingChange]);

  useEffect(() => {
    if (!brand || !model) return;
    let active = true;
    fetchFipeOptions(authFetch, `${baseUrl}/fipe/cars/brands/${encodeURIComponent(brand)}/models/${encodeURIComponent(model)}/years`)
      .then(data => { if (active) setYears(data); })
      .catch(() => { if (active) setError('Não foi possível carregar os anos FIPE.'); })
      .finally(() => { if (active) { setLoading(false); onLoadingChange(false); } });
    return () => { active = false; };
  }, [authFetch, baseUrl, brand, model, onLoadingChange]);

  useEffect(() => {
    if (!brand || !model || !year) return;
    let active = true;
    fetchFipePrice(authFetch, `${baseUrl}/fipe/cars/brands/${encodeURIComponent(brand)}/models/${encodeURIComponent(model)}/years/${encodeURIComponent(year)}`)
      .then(value => {
        if (active) {
          setPrice(value);
          onChange({ brandCode: brand, modelCode: model, yearCode: year });
        }
      })
      .catch(() => { if (active) setError('Não foi possível consultar o preço FIPE.'); })
      .finally(() => { if (active) { setLoading(false); onLoadingChange(false); } });
    return () => { active = false; };
  }, [authFetch, baseUrl, brand, model, year, onChange, onLoadingChange]);

  const resetReference = () => { onChange(null); setPrice(null); setError(null); };
  const updateLoading = (value: boolean) => { setLoading(value); onLoadingChange(value); };
  const selectClass = 'h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white';
  const matchingBrands = matchingFipeBrands(brands, vehicleBrand);
  const matchingModels = matchingFipeModels(models, vehicleModel);
  const matchingYears = years.filter(option => {
    const yearCode = option.code.split('-')[0];
    return yearCode === String(modelYear) || yearCode === '32000';
  });

  return (
    <section className="space-y-3 rounded-lg border border-[#e0e3e5] p-3" aria-labelledby="fipe-fields-title">
      <div>
        <h3 id="fipe-fields-title" className="text-sm font-semibold text-[#191c1e]">Referência FIPE</h3>
        <p className="mt-1 text-[11px] text-[#667085]">Selecione a marca, versão e ano/combustível correspondentes ao veículo. As opções são filtradas pelo cadastro.</p>
      </div>
      <div className="space-y-1">
        <Label htmlFor="fipe-brand">Marca FIPE</Label>
        <Select id="fipe-brand" className={selectClass} value={brand} disabled={!matchingBrands.length} onChange={event => {
          resetReference(); updateLoading(Boolean(event.target.value)); setBrand(event.target.value); setModel(''); setYear(''); setModels([]); setYears([]);
        }}>
          <option value="">Selecione a marca</option>
          {matchingBrands.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="fipe-model">Modelo e versão FIPE</Label>
        <Select id="fipe-model" className={selectClass} value={model} disabled={!matchingModels.length} onChange={event => {
          resetReference(); updateLoading(Boolean(event.target.value)); setModel(event.target.value); setYear(''); setYears([]);
        }}>
          <option value="">Selecione o modelo e versão</option>
          {matchingModels.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="fipe-year">Ano-modelo e combustível FIPE</Label>
        <Select id="fipe-year" className={selectClass} value={year} disabled={!matchingYears.length} onChange={event => {
          resetReference(); updateLoading(Boolean(event.target.value)); setYear(event.target.value);
        }}>
          <option value="">Selecione o ano e combustível</option>
          {matchingYears.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
        </Select>
      </div>
      {loading && <p role="status" className="text-xs text-[#667085]">Consultando FIPE...</p>}
      {error && <p role="alert" className="text-xs text-[#93000b]">{error}</p>}
      {!loading && !error && vehicleBrand && !matchingBrands.length && <p className="text-xs text-[#93000b]">Marca não encontrada na FIPE.</p>}
      {!loading && !error && brand && vehicleModel && !matchingModels.length && <p className="text-xs text-[#93000b]">Modelo não encontrado na FIPE.</p>}
      {!loading && !error && model && !matchingYears.length && <p className="text-xs text-[#93000b]">Ano-modelo não encontrado na FIPE.</p>}
      {price !== null && <p className="text-sm font-semibold text-[#191c1e]">Preço FIPE: {formatPrice(price)}</p>}
    </section>
  );
}
