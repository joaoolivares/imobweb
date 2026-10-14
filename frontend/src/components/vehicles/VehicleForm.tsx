'use client';

import { Fragment, useState, useEffect, useRef } from 'react';
import { useAuth } from '@/lib/authContext';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VehicleStatus } from '@/modules/vehicles/vehicle-status.enum';
import { FuelType } from '@/modules/vehicles/vehicle.enums';
import { TransmissionType } from '@/modules/vehicles/vehicle.enums';

const vehicleColors: readonly string[] = [
  'Branco',
  'Preto',
  'Prata',
  'Cinza',
  'Vermelho',
  'Azul',
  'Verde',
  'Amarelo',
  'Marrom',
  'Bege',
  'Dourado',
  'Laranja',
  'Roxo',
  'Vinho',
];

const vehicleColorSwatches: Record<string, string> = {
  Branco: '#f5f5f5',
  Preto: '#171717',
  Prata: '#c0c0c0',
  Cinza: '#737373',
  Vermelho: '#dc2626',
  Azul: '#2563eb',
  Verde: '#15803d',
  Amarelo: '#eab308',
  Marrom: '#78350f',
  Bege: '#d6c2a1',
  Dourado: '#d4af37',
  Laranja: '#ea580c',
  Roxo: '#7e22ce',
  Vinho: '#7f1d1d',
};

function formatPriceInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}

function parsePriceInput(value: string): number | null {
  const normalized = value.replace(/[^\d.,]/g, '');
  if (!normalized) return null;

  const decimalIndex = Math.max(normalized.lastIndexOf(','), normalized.lastIndexOf('.'));
  if (decimalIndex === -1) {
    const amount = Number(normalized);
    return Number.isFinite(amount) ? Math.round(amount * 100) : null;
  }

  const whole = normalized.slice(0, decimalIndex).replace(/[.,]/g, '') || '0';
  const fraction = normalized.slice(decimalIndex + 1).replace(/[.,]/g, '');
  const amount = Number(`${whole}.${fraction}`);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}

interface VehicleFormProps {
  onSubmit: (data: any, files?: File[]) => Promise<void>;
  onCancel?: () => void;
  initialData?: any; // for edit
  isEditing?: boolean;
  vehicleId?: string; // ID of vehicle being edited (if any)
}

interface VehicleMediaItem {
  id: string;
  url: string;
  position: number;
}

interface SelectedVehiclePhoto {
  file: File;
  previewUrl: string;
}

export function VehicleForm({
  onSubmit,
  onCancel,
  initialData,
  isEditing = false,
  vehicleId
}: VehicleFormProps) {
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const totalSteps = 4;

  // Form data state
  const [formData, setFormData] = useState<any>(() => initialData ? {
    brand: initialData.brand,
    model: initialData.model,
    version: initialData.version ?? '',
    status: initialData.status,
    year: initialData.year,
    modelYear: initialData.modelYear,
    mileage: initialData.mileage,
    color: initialData.color ?? '',
    fuelType: initialData.fuelType,
    transmission: initialData.transmission,
    engine: initialData.engine ?? '',
    doors: initialData.doors ?? null,
    price: initialData.price,
    description: initialData.description ?? '',
  } : {
    // Step 1: Basic Info
    brand: '',
    model: '',
    version: '',
    status: VehicleStatus.AVAILABLE,
    // Step 2: Characteristics
    year: new Date().getFullYear(),
    modelYear: new Date().getFullYear(),
    mileage: 0,
    color: '',
    fuelType: FuelType.FLEX,
    transmission: TransmissionType.AUTOMATIC,
    engine: '',
    doors: null,
    // Step 3: Price
    price: 0, // in cents
    // Step 4: Description
    description: '',
    // Step 5: Photos (handled separately)
  });
  const [priceInput, setPriceInput] = useState(() => initialData ? formatPriceInput(initialData.price ?? 0) : '');
  const [brands, setBrands] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);

  // Photo upload state
  const [selectedFiles, setSelectedFiles] = useState<SelectedVehiclePhoto[]>([]);
  const [existingMedia, setExistingMedia] = useState<VehicleMediaItem[]>([]);
  const [uploadedMedia, setUploadedMedia] = useState<VehicleMediaItem[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<any>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [applying, setApplying] = useState<boolean>(false);
  const previewUrls = useRef(new Set<string>());

  const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

  useEffect(() => () => {
    previewUrls.current.forEach(url => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }, []);

  useEffect(() => {
    if (!isEditing || !vehicleId || !user) return;
    let cancelled = false;

    const loadMedia = async () => {
      try {
        const response = await authFetch(`${apiUrl}/vehicles/${vehicleId}/media`);
        if (!response.ok) throw new Error('Não foi possível carregar a galeria do veículo.');
        const media = await response.json() as VehicleMediaItem[];
        if (!cancelled) {
          setExistingMedia(media);
          setUploadedMedia(media);
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erro ao carregar a galeria.');
      }
    };

    void loadMedia();
    return () => { cancelled = true; };
  }, [apiUrl, authFetch, isEditing, user, vehicleId]);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    const loadBrands = async () => {
      try {
        const response = await authFetch(`${apiUrl}/vehicles/brands`);
        if (!response.ok) throw new Error('Não foi possível carregar as marcas');
        const data: string[] = await response.json();
        if (!cancelled) setBrands(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar marcas');
      }
    };

    void loadBrands();
    return () => {
      cancelled = true;
    };
  }, [apiUrl, authFetch, user]);

  useEffect(() => {
    if (!user || !formData.brand) return;

    let cancelled = false;
    const loadModels = async () => {
      try {
        const response = await authFetch(
          `${apiUrl}/vehicles/brands/${encodeURIComponent(formData.brand)}/models`
        );
        if (!response.ok) throw new Error('Não foi possível carregar os modelos');
        const data: string[] = await response.json();
        if (!cancelled) setModels(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar modelos');
      }
    };

    void loadModels();
    return () => {
      cancelled = true;
    };
  }, [apiUrl, authFetch, formData.brand, user]);

  // Handle input change (non-file)
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      // handled separately
      if (files) {
        setSelectedFiles(Array.from(files));
      }
    } else {
      if (name === 'brand') {
        setModels([]);
        setFormData((prev) => ({ ...prev, brand: value, model: '' }));
        return;
      }
      const isNumericField = type === 'number' || name === 'doors';
      const fieldValue = isNumericField && value !== '' ? Number(value) : value;
      setFormData((prev) => ({ ...prev, [name]: fieldValue }));
    }
  };

  // Handle file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const maxFiles = Math.max(0, 10 - existingMedia.length);
      if (files.length > maxFiles) {
        setError('Selecione no máximo 10 fotos por veículo.');
      }
      if (files.length <= maxFiles) setError(null);
      selectedFiles.forEach(({ previewUrl }) => {
        URL.revokeObjectURL(previewUrl);
        previewUrls.current.delete(previewUrl);
      });
      setSelectedFiles(files.slice(0, maxFiles).map(file => {
        const previewUrl = URL.createObjectURL(file);
        previewUrls.current.add(previewUrl);
        return { file, previewUrl };
      }));
    }
  };

  // Remove a file by index
  const removeFile = (index: number) => {
    const selected = selectedFiles[index];
    if (selected) {
      URL.revokeObjectURL(selected.previewUrl);
      previewUrls.current.delete(selected.previewUrl);
    }
    setSelectedFiles(current => current.filter((_, i) => i !== index));
  };

  const handleRemoveMedia = async (mediaId: string) => {
    if (!vehicleId) return;
    setUploading(true);
    setError(null);
    try {
      const response = await authFetch(`${apiUrl}/vehicles/${vehicleId}/media/${mediaId}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Não foi possível remover a foto.');
      setExistingMedia(current => current.filter(media => media.id !== mediaId));
      setUploadedMedia(current => current.filter(media => media.id !== mediaId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erro ao remover a foto.');
    } finally {
      setUploading(false);
    }
  };

  const validateForm = () => {
    if (!formData.brand || !formData.model) {
      setError('Selecione a marca e o modelo do veículo.');
      return false;
    }
    if (parsePriceInput(priceInput) === null) {
      setError('Informe um preço válido para o veículo.');
      return false;
    }
    if (
      formData.year < 1886 ||
      formData.modelYear < 1886 ||
      formData.mileage < 0 ||
      !formData.color ||
      !formData.fuelType ||
      !formData.transmission ||
      (formData.doors !== null && formData.doors < 2)
    ) {
      setError('Revise os dados e especificações do veículo.');
      return false;
    }
    if (selectedFiles.length + existingMedia.length > 10) {
      setError('Selecione no máximo 10 fotos por veículo.');
      return false;
    }
    return true;
  };

  const validateStep = (stepNumber: number) => {
    if (stepNumber === 1) {
      return Boolean(formData.brand && formData.model && parsePriceInput(priceInput) !== null);
    }
    if (stepNumber === 2) {
      return Boolean(
        formData.year >= 1886 &&
        formData.modelYear >= 1886 &&
        formData.mileage >= 0 &&
        formData.color &&
        formData.fuelType &&
        formData.transmission &&
        (formData.doors === null || formData.doors >= 2)
      );
    }
    if (stepNumber === 4) {
      return selectedFiles.length + existingMedia.length <= 10;
    }
    return true;
  };

  // Upload photos to backend
  const handleUpload = async () => {
    if (!selectedFiles.length || !vehicleId) {
      setError('Nenhum arquivo selecionado ou ID do veículo ausente');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const formDataObj = new FormData();
      selectedFiles.forEach(({ file }) => {
        formDataObj.append('files', file);
      });
      formDataObj.append('type', 'PHOTO');
      formDataObj.append('position', String(existingMedia.length));
      const response = await authFetch(`${apiUrl}/vehicles/${vehicleId}/media/bulk`, {
        method: 'POST',
        body: formDataObj,
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to upload media');
      }
      const data = await response.json() as VehicleMediaItem[];
      setUploadedMedia(current => [...current, ...data]);
      setExistingMedia(current => [...current, ...data]);
      selectedFiles.forEach(({ previewUrl }) => {
        URL.revokeObjectURL(previewUrl);
        previewUrls.current.delete(previewUrl);
      });
      setSelectedFiles([]);
      setError(null);
    } catch (err: any) {
      setError(err?.message ?? 'Erro desconhecido');
    } finally {
      setUploading(false);
    }
  };

  // Analyze uploaded media with AI
  const handleAnalyze = async () => {
    if (!uploadedMedia.length || !vehicleId) {
      setError('Nenhuma mídia carregada ou ID do veículo ausente');
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const mediaIds = uploadedMedia.map(m => m.id);
      const response = await authFetch(`${apiUrl}/vehicles/${vehicleId}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mediaIds }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to analyze media');
      }
      const data = await response.json();
      // Expect { suggestions: { field: {value, confidence}, ... } }
      setAiSuggestions(data.suggestions ?? {});
    } catch (err: any) {
      setError(err?.message ?? 'Erro desconhecido');
    } finally {
      setAnalyzing(false);
    }
  };

  // Apply a single suggestion
  const handleApplySuggestion = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (field === 'price') setPriceInput(formatPriceInput(Number(value)));
    // Remove from suggestions to avoid reapplying
    setAiSuggestions(prev => {
      if (!prev) return null;
      const { [field]: omitted, ...rest } = prev;
      return Object.keys(rest).length ? rest : null;
    });
  };

  // Apply all suggestions
  const handleApplyAll = () => {
    if (!aiSuggestions) return;
    setApplying(true);
    try {
      const updates: any = {};
      for (const [field, { value }] of Object.entries(aiSuggestions)) {
        updates[field] = value;
      }
      setFormData(prev => ({ ...prev, ...updates }));
      if (updates.price !== undefined) setPriceInput(formatPriceInput(Number(updates.price)));
      setAiSuggestions(null);
    } finally {
      setApplying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(step)) {
      setError(step === 1
        ? 'Preencha marca, modelo e um preço válido.'
        : step === 2
          ? 'Revise os dados e especificações do veículo.'
          : 'Selecione no máximo 10 fotos por veículo.');
      return;
    }
    if (step < totalSteps) {
      setError(null);
      setStep(current => current + 1);
      return;
    }
    if (!validateForm()) return;

    setLoading(true);
    setError(null);
    try {
      // Prepare data for API (include uploaded media URLs? we rely on backend relation)
      const vehicleData = {
        ...formData,
        price: parsePriceInput(priceInput) ?? 0,
        // photos handled via separate endpoint; we don't send in main payload
      };
      await onSubmit(vehicleData, selectedFiles.map(({ file }) => file));
      // Reset form
      setFormData({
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
      });
      setPriceInput('');
      selectedFiles.forEach(({ previewUrl }) => {
        URL.revokeObjectURL(previewUrl);
        previewUrls.current.delete(previewUrl);
      });
      setSelectedFiles([]);
      setUploadedMedia([]);
      setAiSuggestions(null);
      if (!isEditing) {
        router.push('/veiculos');
      }
    } catch (err: any) {
      setError(err?.message ?? 'Erro desconhecido');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold">
          {isEditing ? 'Editar Veículo' : 'Novo Veículo'}
        </h2>
        {onCancel && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onCancel}
            aria-label="Cancelar"
          >
            ×
          </Button>
        )}
      </div>

      {/* Step Indicator */}
      <div className="flex items-center space-x-2 text-xs text-muted-foreground">
        {[1, 2, 3, 4].map((s) => (
          <Fragment key={s}>
            <div
              className={`flex h-2 w-2 rounded-full ${
                s < step
                  ? 'bg-primary'
                  : s === step
                  ? 'bg-primary/50'
                  : 'bg-muted'
              }`}
            />
            {s < totalSteps && <div className="w-px bg-muted" />}
          </Fragment>
        ))}
      </div>

      {/* Step Content */}
      {step === 1 && (
        <>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="brand">Marca</Label>
              <Select
                name="brand"
                id="brand"
                value={formData.brand}
                onChange={handleChange}
                required
                disabled={brands.length === 0}
              >
                <option value="">Selecione uma marca</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="model">Modelo</Label>
              <Select
                name="model"
                id="model"
                value={formData.model}
                onChange={handleChange}
                required
                disabled={!formData.brand || models.length === 0}
              >
                <option value="">Selecione um modelo</option>
                {formData.model && !models.includes(formData.model) && (
                  <option value={formData.model}>{formData.model}</option>
                )}
                {models.map((model) => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="version">Versão (opcional)</Label>
              <Input
                id="version"
                name="version"
                value={formData.version}
                onChange={handleChange}
                placeholder="Ex: XEi"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                {Object.values(VehicleStatus).map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="price">Preço (R$)</Label>
              <div className="flex items-center space-x-2">
                <span className="text-xs text-muted-foreground">R$ </span>
                <Input
                  id="price"
                  name="price"
                  type="text"
                  inputMode="decimal"
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value.replace(/[^\d.,]/g, ''))}
                  placeholder="0,00"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="vehiclePhotos">Fotos do Veículo</Label>
              <input
                id="vehiclePhotos"
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => document.getElementById('vehiclePhotos')?.click()}
              >
                Selecionar Fotos
              </Button>
              <p className="text-xs text-muted-foreground">
                {selectedFiles.length
                  ? `${selectedFiles.length} foto(s) selecionada(s)`
                  : 'Você pode selecionar até 10 fotos.'}
              </p>
              {selectedFiles.map(({ file }, index) => (
                <div key={`${file.name}-${file.lastModified}`} className="flex items-center justify-between gap-3">
                  <span className="truncate text-sm">{file.name}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remover ${file.name}`}
                    onClick={() => removeFile(index)}
                  >
                    ×
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="year">Ano de Fabricação</Label>
              <Input
                id="year"
                name="year"
                type="number"
                value={formData.year}
                onChange={handleChange}
                min={1886}
                max={new Date().getFullYear() + 2}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="modelYear">Ano do Modelo</Label>
              <Input
                id="modelYear"
                name="modelYear"
                type="number"
                value={formData.modelYear}
                onChange={handleChange}
                min={1886}
                max={new Date().getFullYear() + 2}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mileage">Quilometragem (KM)</Label>
              <Input
                id="mileage"
                name="mileage"
                type="number"
                value={formData.mileage}
                onChange={handleChange}
                min={0}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Cor</Label>
              <div className="flex items-center gap-3">
                <Select
                  id="color"
                  name="color"
                  value={formData.color}
                  onChange={handleChange}
                  className="appearance-auto cursor-pointer"
                  required
                >
                  <option value="">Selecione uma cor</option>
                  {formData.color && !vehicleColors.includes(formData.color) && (
                    <option value={formData.color}>{formData.color}</option>
                  )}
                  {vehicleColors.map((color) => (
                    <option key={color} value={color}>{color}</option>
                  ))}
                </Select>
                <span
                  aria-hidden="true"
                  className="size-6 shrink-0 rounded-full border border-border"
                  style={{ backgroundColor: vehicleColorSwatches[formData.color] ?? 'transparent' }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fuelType">Tipo de Combustível</Label>
              <Select
                id="fuelType"
                name="fuelType"
                value={formData.fuelType}
                onChange={handleChange}
              >
                {Object.values(FuelType).map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="transmission">Transmissão</Label>
              <Select
                id="transmission"
                name="transmission"
                value={formData.transmission}
                onChange={handleChange}
              >
                {Object.values(TransmissionType).map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="engine">Motor (opcional)</Label>
              <Input
                id="engine"
                name="engine"
                value={formData.engine}
                onChange={handleChange}
                placeholder="Ex: 2.0L"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doors">Portas</Label>
              <Select
                id="doors"
                name="doors"
                value={formData.doors ?? ''}
                onChange={handleChange}
              >
                <option value="">Selecione</option>
                {[2, 3, 4, 5, 6].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="description">Descrição (opcional)</Label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                placeholder="Descreva o veículo..."
                className="w-full p-2 border border-input bg-background rounded-md"
              />
            </div>
          </div>
        </>
      )}

      {step === 4 && (
        <>
          <div className="space-y-4">
            <div className="space-y-2">
              {!isEditing && (
                <p className="text-sm text-muted-foreground">
                  {selectedFiles.length
                    ? `${selectedFiles.length} foto(s) serão enviadas ao salvar o veículo.`
                    : 'Nenhuma foto selecionada na primeira etapa.'}
                </p>
              )}
              {isEditing && (
                <>
              <Label htmlFor="photos">Fotos do Veículo</Label>
              {existingMedia.length > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {existingMedia.map((media, index) => (
                    <div key={media.id} className="group relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
                      <div role="img" aria-label={`Foto ${index + 1} do veículo`} className="size-full bg-cover bg-center" style={{ backgroundImage: `url("${media.url}")` }} />
                      <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-semibold text-white">Foto {index + 1}</span>
                      <button type="button" onClick={() => void handleRemoveMedia(media.id)} disabled={uploading} aria-label={`Remover foto ${index + 1}`} className="absolute bottom-1 right-1 grid size-7 place-items-center rounded bg-black/65 text-white transition hover:bg-destructive disabled:opacity-50">×</button>
                    </div>
                  ))}
                </div>
              )}
              <div className="space-y-2">
                <input
                  id="photos"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  onClick={() => document.getElementById('photos')?.click()}
                >
                  Selecionar Fotos
                </Button>
                {selectedFiles.length > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {selectedFiles.length} foto(s) selecionada(s)
                  </p>
                )}
              </div>
              <div className="space-y-2">
                {selectedFiles.map(({ file, previewUrl }, index) => (
                  <div key={`${file.name}-${file.lastModified}`} className="flex items-center space-x-2 mb-2">
                    <div role="img" aria-label={`Prévia ${file.name}`} className="size-10 rounded bg-cover bg-center" style={{ backgroundImage: `url("${previewUrl}")` }} />
                    <span className="truncate w-32">{file.name}</span>
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeFile(index)} aria-label={`Remover ${file.name}`} className="ml-2">×</Button>
                  </div>
                ))}
              </div>
                </>
              )}
              <div className="space-y-2">
                {isEditing && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleUpload}
                    disabled={uploading || !selectedFiles.length || !vehicleId}
                  >
                    {uploading ? 'Fazendo upload...' : 'Fazer Upload das Fotos'}
                  </Button>
                )}
                {uploadedMedia.length > 0 && (
                  <>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {uploadedMedia.length} foto(s) carregada(s)
                    </p>
                    {isEditing && vehicleId && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleAnalyze}
                          disabled={analyzing || !uploadedMedia.length}
                        >
                          {analyzing ? 'Analisando...' : 'Analisar com IA'}
                        </Button>
                        {aiSuggestions && (
                          <>
                            <div className="space-y-4">
                              <h3 className="font-semibold">Sugestões da IA</h3>
                              <div className="space-y-2">
                                {Object.entries(aiSuggestions).map(([field, { value, confidence }]) => (
                                  <div key={field} className="flex items-center space-x-4 p-2 bg-muted rounded">
                                    <div className="w-1/3">
                                      <span className="font-medium">{field}</span>
                                      <span className="text-sm text-muted-foreground block">:{' '}</span>
                                      <span className="block">{typeof value === 'number' ? value.toLocaleString() : String(value)}</span>
                                    </div>
                                    <div className="w-1/3 flex items-center">
                                      <div className="w-full bg-muted h-2 rounded">
                                        <div
                                          className={`bg-primary h-2 rounded`}
                                          style={{ width: `${confidence}%` }}
                                        ></div>
                                      </div>
                                      <span className="ml-2 text-xs">{confidence}%</span>
                                    </div>
                                    <div className="w-1/3 flex space-x-2">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="xs"
                                        onClick={() => handleApplySuggestion(field, value)}
                                      >
                                        Aplicar
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                              <div className="space-y-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={handleApplyAll}
                                  disabled={applying || !aiSuggestions}
                                >
                                  {applying ? 'Aplicando...' : 'Aplicar Tudo'}
                                </Button>
                              </div>
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Navigation Buttons */}
      <div className="flex justify-between items-center">
        <div className="flex space-x-3">
          {step > 1 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(step - 1)}
              disabled={loading}
            >
              Voltar
            </Button>
          )}
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
            >
              Cancelar
            </Button>
          )}
        </div>
        <Button
          type="submit"
          variant={isEditing ? 'primary' : 'primary'}
          disabled={loading}
        >
          {loading ? 'Salvando...' : step < totalSteps ? 'Próxima etapa' : isEditing ? 'Atualizar Veículo' : 'Salvar Veículo'}
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 text-destructive border border-destructive rounded-md">
          <p>{error}</p>
        </div>
      )}
    </form>
  );
}