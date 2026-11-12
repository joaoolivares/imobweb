'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ImagePlus,
  LoaderCircle,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/authContext';
import { formatCurrencyInput, formatPrice, parseCurrencyInput } from '@/lib/utils';
import { fetchFipePrice, isOutsideFipeRange } from '@/lib/fipe';
import { VehicleFipeFields, type FipeReference, type FipeSelection } from './VehicleFipeFields';
import { FuelType, TransmissionType } from '@/modules/vehicles/vehicle.enums';
import { VehicleStatus } from '@/modules/vehicles/vehicle-status.enum';

export interface VehicleCreateData {
  brand: string;
  model: string;
  version: string;
  status: VehicleStatus;
  year: number;
  modelYear: number;
  mileage: number;
  color: string;
  fuelType: FuelType;
  transmission: TransmissionType;
  engine: string;
  doors: number | null;
  price: number;
  description: string;
  licensePlate: string;
  renavam: string;
  chassis: string;
}

export interface VehicleWorkspaceInitialData
  extends Omit<VehicleCreateData, 'version' | 'engine' | 'licensePlate' | 'renavam' | 'chassis'> {
  version: string | null;
  engine: string | null;
  licensePlate?: string | null;
  renavam?: string | null;
  chassis?: string | null;
}

interface SelectedPhoto {
  file: File;
  previewUrl: string;
}

interface ExistingPhoto {
  id: string;
  url: string;
  position: number;
}

interface VehicleCreateWorkspaceProps {
  onSubmit: (data: VehicleCreateData, files: File[], firstPhotoPosition: number) => Promise<void>;
  onCancel: () => void;
  vehicleId?: string;
  initialData?: VehicleWorkspaceInitialData;
  isEditing?: boolean;
}

type PendingVehicle = { data: VehicleCreateData; files: File[]; firstPhotoPosition: number };
type FipeDialog =
  | { kind: 'warning'; fipePrice: number }
  | { kind: 'unavailable'; message: string };

const colors: readonly string[] = [
  'Branco', 'Preto', 'Prata', 'Cinza', 'Vermelho', 'Azul', 'Verde',
  'Amarelo', 'Marrom', 'Bege', 'Dourado', 'Laranja', 'Roxo', 'Vinho',
];

const colorSwatches: Record<string, string> = {
  Branco: '#f5f5f5', Preto: '#171717', Prata: '#c0c0c0', Cinza: '#737373',
  Vermelho: '#dc2626', Azul: '#2563eb', Verde: '#15803d', Amarelo: '#eab308',
  Marrom: '#78350f', Bege: '#d6c2a1', Dourado: '#d4af37', Laranja: '#ea580c',
  Roxo: '#7e22ce', Vinho: '#7f1d1d',
};

const fuelLabels: Record<FuelType, string> = {
  [FuelType.GASOLINE]: 'Gasolina',
  [FuelType.ETHANOL]: 'Etanol',
  [FuelType.FLEX]: 'Flex',
  [FuelType.DIESEL]: 'Diesel',
  [FuelType.ELECTRIC]: 'Elétrico',
  [FuelType.HYBRID]: 'Híbrido',
};

const transmissionLabels: Record<TransmissionType, string> = {
  [TransmissionType.MANUAL]: 'Manual',
  [TransmissionType.AUTOMATIC]: 'Automática',
  [TransmissionType.SEMI_AUTOMATIC]: 'Semiautomática',
  [TransmissionType.CVT]: 'CVT',
};

const statusLabels: Record<VehicleStatus, string> = {
  [VehicleStatus.AVAILABLE]: 'Disponível no showroom',
  [VehicleStatus.PREPARING]: 'Em preparação',
  [VehicleStatus.RESERVED]: 'Reservado',
  [VehicleStatus.SOLD]: 'Vendido',
  [VehicleStatus.INACTIVE]: 'Inativo',
};

export function VehicleCreateWorkspace({ onSubmit, onCancel, vehicleId, initialData, isEditing = false }: VehicleCreateWorkspaceProps) {
  const { user, fetch: authFetch } = useAuth();
  const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const bffApiUrl = process.env.NEXT_PUBLIC_BFF_BASE_URL || 'http://localhost:3002';
  const [brands, setBrands] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingVehicle, setPendingVehicle] = useState<PendingVehicle | null>(null);
  const [fipeDialog, setFipeDialog] = useState<FipeDialog | null>(null);
  const [fipeReference, setFipeReference] = useState<FipeReference | null>(null);
  const [fipeLoading, setFipeLoading] = useState(!isEditing);
  const [existingPhotos, setExistingPhotos] = useState<ExistingPhoto[]>([]);
  const [photosLoading, setPhotosLoading] = useState(isEditing);
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedPhoto[]>([]);
  const [form, setForm] = useState<VehicleCreateData>(() => initialData ? {
    brand: initialData.brand,
    model: initialData.model,
    version: initialData.version ?? '',
    status: initialData.status,
    year: initialData.year,
    modelYear: initialData.modelYear,
    mileage: initialData.mileage,
    color: initialData.color,
    fuelType: initialData.fuelType,
    transmission: initialData.transmission,
    engine: initialData.engine ?? '',
    doors: initialData.doors,
    price: initialData.price,
    description: initialData.description ?? '',
    licensePlate: initialData.licensePlate ?? '',
    renavam: initialData.renavam ?? '',
    chassis: initialData.chassis ?? '',
  } : {
    brand: '',
    model: '',
    version: '',
    status: VehicleStatus.AVAILABLE,
    year: new Date().getFullYear(),
    modelYear: new Date().getFullYear(),
    mileage: 0,
    color: '',
    fuelType: FuelType.FLEX,
    transmission: TransmissionType.AUTOMATIC,
    engine: '',
    doors: null,
    price: 0,
    description: '',
    licensePlate: '',
    renavam: '',
    chassis: '',
  });
  const [priceInput, setPriceInput] = useState(() => initialData ? formatCurrencyInput(initialData.price) : '');

  const handleFipeSelectionChange = useCallback((selection: FipeSelection) => {
    const { modelYear, fuelType } = selection;
    setFipeReference(
      selection.brandCode && selection.modelCode && selection.yearCode &&
      modelYear !== null && fuelType !== null
        ? { ...selection, modelYear, fuelType }
        : null
    );
    setForm(current => ({
      ...current,
      brand: selection.brandName,
      model: selection.modelName,
      version: '',
      modelYear: modelYear ?? current.modelYear,
      fuelType: fuelType ?? current.fuelType,
    }));
  }, []);

  useEffect(() => {
    if (!user || !isEditing) return;
    let cancelled = false;
    const loadBrands = async () => {
      try {
        const response = await authFetch(`${apiUrl}/vehicles/brands`);
        if (!response.ok) throw new Error('Não foi possível carregar as marcas.');
        const data: string[] = await response.json();
        if (!cancelled) setBrands(data);
      } catch (cause) {
        if (!cancelled) setCatalogError(cause instanceof Error ? cause.message : 'Erro ao carregar marcas.');
      }
    };
    void loadBrands();
    return () => { cancelled = true; };
  }, [apiUrl, authFetch, isEditing, user]);

  useEffect(() => {
    if (!user || !isEditing || !form.brand) return;
    let cancelled = false;
    const loadModels = async () => {
      try {
        const response = await authFetch(`${apiUrl}/vehicles/brands/${encodeURIComponent(form.brand)}/models`);
        if (!response.ok) throw new Error('Não foi possível carregar os modelos.');
        const data: string[] = await response.json();
        if (!cancelled) setModels(data);
      } catch (cause) {
        if (!cancelled) {
          setModels([]);
          setCatalogError(cause instanceof Error ? cause.message : 'Erro ao carregar modelos.');
        }
      }
    };
    void loadModels();
    return () => { cancelled = true; };
  }, [apiUrl, authFetch, form.brand, isEditing, user]);

  useEffect(() => {
    if (!isEditing || !vehicleId || !user) return;
    let cancelled = false;
    const loadPhotos = async () => {
      try {
        const response = await authFetch(`${apiUrl}/vehicles/${vehicleId}/media`);
        if (!response.ok) throw new Error('Não foi possível carregar as fotos do veículo.');
        const photos = await response.json() as ExistingPhoto[];
        if (!cancelled) setExistingPhotos(photos);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erro ao carregar a galeria.');
      } finally {
        if (!cancelled) setPhotosLoading(false);
      }
    };
    void loadPhotos();
    return () => { cancelled = true; };
  }, [apiUrl, authFetch, isEditing, user, vehicleId]);

  const updateField = <K extends keyof VehicleCreateData>(field: K, value: VehicleCreateData[K]) => {
    if (['brand', 'model', 'modelYear'].includes(field) && form[field] !== value) {
      setFipeReference(null);
      if (!isEditing) setFipeLoading(true);
    }
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handlePhotos = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    const availableSlots = Math.max(0, 10 - existingPhotos.length);
    if (files.length > availableSlots) {
      setError('Selecione no máximo 10 fotos por veículo.');
    } else {
      setError(null);
    }
    setSelectedPhotos((current) => {
      current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
      return files.slice(0, availableSlots).map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
    });
  };

  const removePhoto = (index: number) => {
    setSelectedPhotos((current) => {
      const removed = current[index];
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return current.filter((_, photoIndex) => photoIndex !== index);
    });
  };

  const removeExistingPhoto = async (photoId: string) => {
    if (!vehicleId) return;
    setError(null);
    try {
      const response = await authFetch(`${apiUrl}/vehicles/${vehicleId}/media/${photoId}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Não foi possível remover a foto.');
      setExistingPhotos(current => current.filter(photo => photo.id !== photoId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erro ao remover a foto.');
    }
  };

  const saveVehicle = async (pending: PendingVehicle) => {
    try {
      await onSubmit(pending.data, pending.files, pending.firstPhotoPosition);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o veículo.');
    }
  };

  const checkFipePrice = async (pending: PendingVehicle, brandCode: string, modelCode: string, yearCode: string) => {
    const path = `/fipe/cars/brands/${encodeURIComponent(brandCode)}/models/${encodeURIComponent(modelCode)}/years/${encodeURIComponent(yearCode)}`;
    const price = await fetchFipePrice(authFetch, `${bffApiUrl}${path}`);
    if (isOutsideFipeRange(pending.data.price, price)) {
      setFipeDialog({ kind: 'warning', fipePrice: price });
    } else {
      setFipeDialog(null);
      setPendingVehicle(null);
      await saveVehicle(pending);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const price = parseCurrencyInput(priceInput);
    if (!form.brand || !form.model || price === null) {
      setError('Preencha marca, modelo e um preço válido.');
      return;
    }
    if (form.year < 1886 || form.modelYear < 1886 || form.mileage < 0 || !form.color) {
      setError('Revise os dados obrigatórios do veículo.');
      return;
    }
    if (existingPhotos.length + selectedPhotos.length > 10) {
      setError('Selecione no máximo 10 fotos por veículo.');
      return;
    }

    if (saving || fipeDialog || (!isEditing && fipeLoading)) return;
    const pending = { data: { ...form, price }, files: selectedPhotos.map(({ file }) => file), firstPhotoPosition: existingPhotos.length };
    setSaving(true);
    setError(null);
    try {
      if (isEditing) {
        await saveVehicle(pending);
      } else {
        setPendingVehicle(pending);
        if (!fipeReference) {
          setFipeDialog({ kind: 'unavailable', message: 'Nenhuma referência FIPE foi selecionada ou a consulta não está disponível.' });
        } else if (fipeReference.yearCode.split('-')[0] !== String(form.modelYear) && fipeReference.yearCode.split('-')[0] !== '32000') {
          setPendingVehicle(null);
          setError('O ano-modelo selecionado na FIPE deve corresponder ao ano-modelo do veículo.');
        } else {
          await checkFipePrice(pending, fipeReference.brandCode, fipeReference.modelCode, fipeReference.yearCode);
        }
      }
    } catch (cause) {
      setFipeDialog({ kind: 'unavailable', message: cause instanceof Error ? cause.message : 'Não foi possível consultar a FIPE.' });
    } finally {
      setSaving(false);
    }
  };

  const confirmSave = async () => {
    if (!pendingVehicle || saving) return;
    setSaving(true);
    setError(null);
    try {
      await saveVehicle(pendingVehicle);
      setFipeDialog(null);
      setPendingVehicle(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1680px] space-y-5 pb-8">
      <header className="flex flex-col justify-between gap-4 pt-1 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#667085]">
            <Link href="/veiculos" className="transition hover:text-[#b70011]">Gestão de estoque</Link>
            <ArrowRight className="size-3" />
            <span className="text-[#b70011]">{isEditing ? 'Editar cadastro' : 'Novo cadastro'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">{isEditing ? 'Editar Veículo' : 'Novo Veículo'}</h1>
            <span className="rounded-full bg-[#e9edf1] px-2.5 py-1 text-[10px] font-semibold text-[#59637b]">{isEditing ? 'Edição em andamento' : 'Cadastro em andamento'}</span>
            {isEditing && vehicleId && <span className="rounded-md bg-[#f2f4f6] px-2.5 py-1 font-mono text-[10px] text-[#59637b]">ID: {vehicleId}</span>}
          </div>
        </div>
        <Button type="button" variant="secondary" onClick={onCancel} className="self-start rounded-lg border border-[#e0e3e5] bg-white text-[#343a46] sm:self-auto">Cancelar</Button>
      </header>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-[#f1c7c4] bg-[#fff4f3] p-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#dc2626] text-sm font-bold text-white">1</span>
          <div><h2 className="text-xs font-bold text-[#191c1e]">Fotos do veículo</h2><p className="mt-0.5 text-[11px] text-[#59637b]">Selecione imagens para anexar ao cadastro.</p></div>
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-[#e0e3e5] bg-white p-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e9edf1] text-sm font-bold text-[#59637b]">2</span>
          <div><h2 className="text-xs font-bold text-[#191c1e]">Dados e especificações</h2><p className="mt-0.5 text-[11px] text-[#59637b]">Preencha e revise as informações do veículo.</p></div>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-[#f0b8b5] bg-[#fff4f3] p-3 text-sm text-[#93000b]">{error}</div>}

      <form onSubmit={handleSubmit} inert={fipeDialog ? true : undefined} className="grid items-start gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <section className="rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div><h2 className="text-sm font-semibold text-[#191c1e]">Fotos do Veículo</h2><p className="mt-1 text-xs text-[#667085]">Até 10 fotos em alta resolução (PNG, JPG ou WEBP).</p></div>
              <span className="shrink-0 rounded-full bg-[#eef1f4] px-2.5 py-1 text-[10px] font-semibold text-[#59637b]">{existingPhotos.length + selectedPhotos.length} de 10</span>
            </div>
            <label htmlFor="vehicle-create-photos" className="group relative flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#cfd5dc] bg-[#f4f6f8] px-5 py-7 text-center transition hover:border-[#dc2626]/50 hover:bg-[#fff7f6]">
              <span className="mb-2 grid size-12 place-items-center rounded-full bg-[#e4e7eb] text-[#b70011] transition group-hover:scale-105 group-hover:bg-[#ffe4e1]"><UploadCloud className="size-6" /></span>
              <span className="text-sm font-semibold text-[#343a46]">Arraste ou clique para selecionar fotos</span>
              <span className="mt-1 text-[11px] text-[#667085]">{isEditing ? 'Novas fotos serão enviadas ao salvar as alterações.' : 'As fotos serão enviadas junto ao salvar o veículo.'}</span>
              <input id="vehicle-create-photos" type="file" accept="image/*" multiple onChange={handlePhotos} disabled={photosLoading} className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-wait" />
            </label>

            {photosLoading ? (
              <div className="mt-4 grid min-h-24 place-items-center text-xs text-[#667085]">Carregando galeria...</div>
            ) : existingPhotos.length + selectedPhotos.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {existingPhotos.map((photo, index) => (
                  <div key={photo.id} className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-[#e9edf1]">
                    <div role="img" aria-label={`Foto existente ${index + 1}`} className="size-full bg-cover bg-center transition group-hover:scale-105" style={{ backgroundImage: `url("${photo.url}")` }} />
                    <span className="absolute left-1.5 top-1.5 rounded bg-white/90 px-1.5 py-0.5 text-[9px] font-bold text-[#343a46]">{index === 0 ? 'Foto principal' : `Foto ${index + 1}`}</span>
                    <button type="button" onClick={() => void removeExistingPhoto(photo.id)} aria-label={`Remover foto ${index + 1}`} className="absolute bottom-1.5 right-1.5 grid size-7 place-items-center rounded-md bg-black/60 text-white transition hover:bg-[#b70011]"><Trash2 className="size-3.5" /></button>
                  </div>
                ))}
                {selectedPhotos.map(({ file, previewUrl }, index) => (
                  <div key={`${file.name}-${file.lastModified}`} className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-[#e9edf1]">
                    <div role="img" aria-label={`Prévia ${file.name}`} className="size-full bg-cover bg-center transition group-hover:scale-105" style={{ backgroundImage: `url("${previewUrl}")` }} />
                    <span className="absolute left-1.5 top-1.5 rounded bg-white/90 px-1.5 py-0.5 text-[9px] font-bold text-[#343a46]">Nova foto {index + 1}</span>
                    <button type="button" onClick={() => removePhoto(index)} aria-label={`Remover ${file.name}`} className="absolute bottom-1.5 right-1.5 grid size-7 place-items-center rounded-md bg-black/60 text-white transition hover:bg-[#b70011]"><Trash2 className="size-3.5" /></button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Galeria de fotos vazia">
                {[0, 1, 2, 3].map((slot) => <div key={slot} className="grid aspect-[4/3] place-items-center rounded-lg bg-[#f1f3f5] text-[#a2aab5]"><ImagePlus className="size-5" /></div>)}
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-[#f4f6f8] px-3 py-2.5 text-[11px] text-[#59637b]">
              <span className={`size-2 rounded-full ${existingPhotos.length + selectedPhotos.length ? 'bg-emerald-500' : 'bg-[#a2aab5]'}`} />
              {selectedPhotos.length ? `${existingPhotos.length} foto(s) mantida(s), ${selectedPhotos.length} nova(s) para envio` : existingPhotos.length ? `${existingPhotos.length} foto(s) carregada(s) na galeria` : 'Aguardando seleção de fotos'}
            </div>
          </section>

          <section className="rounded-xl border border-[#e0e3e5] bg-[#f1f3f5] p-4">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#dc2626] text-white"><Sparkles className="size-5" /></span>
              <div><h2 className="text-xs font-semibold text-[#191c1e]">Reconhecimento inteligente</h2><p className="mt-1 text-[11px] leading-5 text-[#59637b]">A análise das fotos fica disponível após salvar o veículo, quando as imagens já estiverem vinculadas ao cadastro.</p></div>
            </div>
          </section>

        </div>

        <section className="space-y-4 rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#e8ebef] pb-3">
            <div><h2 className="text-base font-semibold text-[#191c1e] [font-family:'Space_Grotesk',sans-serif]">Dados do Veículo</h2><p className="mt-1 text-[11px] text-[#667085]">Revise as informações antes de salvar.</p></div>
            <span className="grid size-8 place-items-center rounded-full bg-[#eef1f4] text-[#b70011]"><Check className="size-4" /></span>
          </div>

          {!isEditing && user ? (
            <VehicleFipeFields onChange={handleFipeSelectionChange} onLoadingChange={setFipeLoading} />
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="brand">Marca <span className="text-[#b70011]">*</span></Label>
                <Select id="brand" name="brand" value={form.brand} onChange={(event) => { updateField('brand', event.target.value); updateField('model', ''); setModels([]); }} required disabled={!brands.length} className="h-11 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white">
                  <option value="">{brands.length ? 'Selecione a marca' : 'Carregando marcas...'}</option>
                  {form.brand && !brands.includes(form.brand) && <option value={form.brand}>{form.brand}</option>}
                  {brands.map((brand) => <option key={brand} value={brand}>{brand}</option>)}
                </Select>
                {catalogError && <p role="alert" className="text-[11px] text-[#93000b]">{catalogError}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="model">Modelo <span className="text-[#b70011]">*</span></Label>
                <Select id="model" name="model" value={form.model} onChange={(event) => updateField('model', event.target.value)} required disabled={!form.brand || !models.length} className="h-11 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white">
                  <option value="">{form.brand ? 'Selecione o modelo' : 'Selecione uma marca primeiro'}</option>
                  {form.model && !models.includes(form.model) && <option value={form.model}>{form.model}</option>}
                  {models.map((model) => <option key={model} value={model}>{model}</option>)}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="version">Versão <span className="font-normal text-[#667085]">(opcional)</span></Label>
                <Input id="version" value={form.version} onChange={(event) => updateField('version', event.target.value)} placeholder="Ex: EXL 2.0 16V Flex Aut. 4p" className="h-11 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="status">Status de Pátio <span className="text-[#b70011]">*</span></Label>
            <Select id="status" value={form.status} onChange={(event) => updateField('status', event.target.value as VehicleStatus)} className="h-11 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white">
              {Object.values(VehicleStatus).map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
            </Select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2"><Label htmlFor="price">Preço de Venda (R$) <span className="text-[#b70011]">*</span></Label><span className="text-[10px] font-semibold text-[#b70011]">Valor de anúncio</span></div>
            <Input id="price" inputMode="numeric" value={priceInput} onChange={(event) => {
              const cents = parseCurrencyInput(event.target.value);
              setPriceInput(cents === null ? '' : formatCurrencyInput(cents));
            }} placeholder="R$ 0,00" required className="h-12 rounded-lg border-0 bg-[#f0f2f5] text-lg font-semibold tabular-nums focus-visible:bg-white" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="year">Ano de fabricação <span className="text-[#b70011]">*</span></Label><Input id="year" type="number" min={1886} max={new Date().getFullYear() + 2} value={form.year} onChange={(event) => updateField('year', Number(event.target.value))} required className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" /></div>
            {isEditing && <div className="space-y-1.5"><Label htmlFor="modelYear">Ano do modelo <span className="text-[#b70011]">*</span></Label><Input id="modelYear" type="number" min={1886} max={new Date().getFullYear() + 2} value={form.modelYear} onChange={(event) => updateField('modelYear', Number(event.target.value))} required className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" /></div>}
            <div className="space-y-1.5"><Label htmlFor="mileage">Quilometragem <span className="text-[#b70011]">*</span></Label><Input id="mileage" type="number" min={0} value={form.mileage} onChange={(event) => updateField('mileage', Number(event.target.value))} required className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" /></div>
            <div className="space-y-1.5"><Label htmlFor="doors">Portas</Label><Select id="doors" value={form.doors ?? ''} onChange={(event) => updateField('doors', event.target.value ? Number(event.target.value) : null)} className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white"><option value="">Selecione</option>{[2, 3, 4, 5, 6].map((doors) => <option key={doors} value={doors}>{doors}</option>)}</Select></div>
            {isEditing && <div className="space-y-1.5"><Label htmlFor="fuelType">Combustível</Label><Select id="fuelType" value={form.fuelType} onChange={(event) => updateField('fuelType', event.target.value as FuelType)} className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white">{Object.values(FuelType).map((fuel) => <option key={fuel} value={fuel}>{fuelLabels[fuel]}</option>)}</Select></div>}
            <div className="space-y-1.5"><Label htmlFor="transmission">Transmissão</Label><Select id="transmission" value={form.transmission} onChange={(event) => updateField('transmission', event.target.value as TransmissionType)} className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white">{Object.values(TransmissionType).map((transmission) => <option key={transmission} value={transmission}>{transmissionLabels[transmission]}</option>)}</Select></div>
          </div>

          <div className="grid grid-cols-[1fr_auto] items-end gap-3">
            <div className="space-y-1.5"><Label htmlFor="color">Cor <span className="text-[#b70011]">*</span></Label><Select id="color" value={form.color} onChange={(event) => updateField('color', event.target.value)} required className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white"><option value="">Selecione a cor</option>{form.color && !colors.includes(form.color) && <option value={form.color}>{form.color}</option>}{colors.map((color) => <option key={color} value={color}>{color}</option>)}</Select></div>
            <span aria-hidden="true" className="mb-1 size-7 rounded-full border border-[#d6dbe2]" style={{ backgroundColor: colorSwatches[form.color] ?? 'transparent' }} />
          </div>

          <div className="space-y-1.5"><Label htmlFor="engine">Motor <span className="font-normal text-[#667085]">(opcional)</span></Label><Input id="engine" value={form.engine} onChange={(event) => updateField('engine', event.target.value)} placeholder="Ex: 2.0 16V" className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" /></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5"><Label htmlFor="licensePlate">Placa <span className="font-normal text-[#667085]">(opcional)</span></Label><Input id="licensePlate" value={form.licensePlate} onChange={(event) => updateField('licensePlate', event.target.value.toUpperCase())} maxLength={8} placeholder="ABC1D23" className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm uppercase focus-visible:bg-white" /></div>
            <div className="space-y-1.5"><Label htmlFor="renavam">Renavam <span className="font-normal text-[#667085]">(opcional)</span></Label><Input id="renavam" inputMode="numeric" value={form.renavam} onChange={(event) => updateField('renavam', event.target.value.replace(/\D/g, ''))} maxLength={11} placeholder="00000000000" className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm focus-visible:bg-white" /></div>
            <div className="space-y-1.5"><Label htmlFor="chassis">Chassi <span className="font-normal text-[#667085]">(opcional)</span></Label><Input id="chassis" value={form.chassis} onChange={(event) => updateField('chassis', event.target.value.toUpperCase())} maxLength={17} placeholder="17 caracteres" className="h-10 rounded-lg border-0 bg-[#f0f2f5] text-sm uppercase focus-visible:bg-white" /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="description">Descrição <span className="font-normal text-[#667085]">(opcional)</span></Label><textarea id="description" value={form.description} onChange={(event) => updateField('description', event.target.value)} rows={3} placeholder="Descreva os diferenciais do veículo..." className="w-full resize-y rounded-lg border-0 bg-[#f0f2f5] px-3 py-2.5 text-sm outline-none transition focus:bg-white focus:ring-2 focus:ring-[#dc2626]/15" /></div>

          <div className="border-t border-[#e8ebef] pt-4">
            <Button type="submit" disabled={saving || (!isEditing && fipeLoading)} className="h-11 w-full gap-2 rounded-lg bg-[#dc2626] font-semibold text-white shadow-[0_4px_14px_rgba(220,38,38,0.22)] transition hover:bg-[#b70011]">
              {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
              {saving ? (isEditing ? 'Salvando alterações...' : 'Consultando FIPE ou salvando...') : isEditing ? 'Salvar alterações' : 'Salvar Veículo & Publicar'}
            </Button>
            <p className="mt-2 text-center text-[10px] text-[#667085]">{isEditing ? 'Os dados e fotos serão atualizados no cadastro do veículo.' : 'Os dados e fotos serão salvos no cadastro do veículo.'}</p>
          </div>
        </section>
      </form>
      {fipeDialog && pendingVehicle && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="fipe-dialog-title" className="w-full max-w-lg space-y-4 rounded-xl bg-white p-5 shadow-xl">
            <h2 id="fipe-dialog-title" className="text-base font-bold text-[#191c1e]">
              {fipeDialog.kind === 'warning' ? 'Preço fora da faixa FIPE' : 'Consulta FIPE indisponível'}
            </h2>
            {fipeDialog.kind === 'warning' ? (
              <p className="text-sm text-[#59637b]">O preço informado ({formatPrice(pendingVehicle.data.price)}) está mais de 20% acima ou abaixo da FIPE ({formatPrice(fipeDialog.fipePrice)}). Deseja salvar mesmo assim?</p>
            ) : (
              <p className="text-sm text-[#59637b]">{fipeDialog.message} Deseja salvar sem comparar o preço com a FIPE?</p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" disabled={saving} onClick={() => { setFipeDialog(null); setPendingVehicle(null); }}>Cancelar</Button>
              <Button type="button" disabled={saving} onClick={() => void confirmSave()} className="bg-[#dc2626] text-white hover:bg-[#b70011]">Salvar mesmo assim</Button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}