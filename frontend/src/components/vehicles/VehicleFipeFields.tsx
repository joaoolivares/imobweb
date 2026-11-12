'use client';

import { useEffect, useState } from 'react';
import { Select } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/authContext';
import { fetchFipeOptions, fetchFipePrice, parseFipeFuelType, type FipeOption } from '@/lib/fipe';
import { FuelType } from '@/modules/vehicles/vehicle.enums';
import { formatPrice } from '@/lib/utils';

export type FipeSelection = {
  brandCode: string;
  brandName: string;
  modelCode: string;
  modelName: string;
  yearCode: string;
  modelYear: number | null;
  fuelType: FuelType | null;
};

export type FipeReference = FipeSelection & {
  modelYear: number;
  fuelType: FuelType;
};

export function VehicleFipeFields({ onChange, onLoadingChange }: {
  onChange: (value: FipeSelection) => void;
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
      .then(value => { if (active) setPrice(value); })
      .catch(() => { if (active) setError('Não foi possível consultar o preço FIPE.'); })
      .finally(() => { if (active) { setLoading(false); onLoadingChange(false); } });
    return () => { active = false; };
  }, [authFetch, baseUrl, brand, model, year, onLoadingChange]);

  const makeSelection = (brandCode: string, modelCode: string, yearCode: string): FipeSelection => {
    const rawModelYear = Number(yearCode.split('-')[0]);
    const modelYear = rawModelYear === 32000
      ? new Date().getFullYear()
      : Number.isInteger(rawModelYear) && rawModelYear >= 1886 && rawModelYear <= 2100
        ? rawModelYear
        : null;
    const yearOption = years.find(option => option.code === yearCode);
    return {
      brandCode,
      brandName: brands.find(option => option.code === brandCode)?.name ?? '',
      modelCode,
      modelName: models.find(option => option.code === modelCode)?.name ?? '',
      yearCode,
      modelYear,
      fuelType: yearOption ? parseFipeFuelType(yearOption.name) : null,
    };
  };

  const resetDisplay = () => { setPrice(null); setError(null); };
  const updateLoading = (value: boolean) => { setLoading(value); onLoadingChange(value); };
  const selectClass = 'h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white';

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="brand">Marca <span className="text-[#b70011]">*</span></Label>
        <Select id="brand" name="brand" className={selectClass} value={brand} disabled={!brands.length} required onChange={event => {
          const nextBrand = event.target.value;
          resetDisplay();
          updateLoading(Boolean(nextBrand));
          setBrand(nextBrand);
          setModel('');
          setYear('');
          setModels([]);
          setYears([]);
          onChange(makeSelection(nextBrand, '', ''));
        }}>
          <option value="">Selecione a marca</option>
          {brands.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="model">Modelo e versão <span className="text-[#b70011]">*</span></Label>
        <Select id="model" name="model" className={selectClass} value={model} disabled={!models.length} required onChange={event => {
          const nextModel = event.target.value;
          resetDisplay();
          updateLoading(Boolean(nextModel));
          setModel(nextModel);
          setYear('');
          setYears([]);
          onChange(makeSelection(brand, nextModel, ''));
        }}>
          <option value="">Selecione o modelo e versão</option>
          {models.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="modelYear">Ano-modelo e combustível <span className="text-[#b70011]">*</span></Label>
        <Select id="modelYear" name="modelYear" className={selectClass} value={year} disabled={!years.length} required onChange={event => {
          const nextYear = event.target.value;
          resetDisplay();
          updateLoading(Boolean(nextYear));
          setYear(nextYear);
          onChange(makeSelection(brand, model, nextYear));
        }}>
          <option value="">Selecione o ano e combustível</option>
          {years.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
        </Select>
      </div>
      {loading && <p role="status" className="text-xs text-[#667085]">Consultando FIPE...</p>}
      {error && <p role="alert" className="text-xs text-[#93000b]">{error}</p>}
      {price !== null && <p className="text-sm font-semibold text-[#191c1e]">Preço FIPE: {formatPrice(price)}</p>}
    </div>
  );
}
