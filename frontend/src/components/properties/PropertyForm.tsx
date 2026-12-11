'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  PROPERTY_STATUS_LABELS,
  PROPERTY_STATUSES,
  PROPERTY_TRANSACTION_LABELS,
  PROPERTY_TRANSACTION_TYPES,
  PROPERTY_TYPE_LABELS,
  PROPERTY_TYPES,
  type PropertyData,
  type PropertyInput,
} from '@/modules/properties/property.types';

type PropertyFormProps = {
  initialData?: PropertyData;
  onSubmit: (data: PropertyInput) => Promise<void>;
  onCancel: () => void;
};

const optionalText = (value: string) => value.trim() || null;

export function PropertyForm({ initialData, onSubmit, onCancel }: PropertyFormProps) {
  const [title, setTitle] = useState(initialData?.title ?? '');
  const [propertyType, setPropertyType] = useState<PropertyInput['propertyType']>(initialData?.propertyType ?? 'APARTMENT');
  const [transactionType, setTransactionType] = useState<PropertyInput['transactionType']>(initialData?.transactionType ?? 'SALE');
  const [status, setStatus] = useState<PropertyInput['status']>(initialData?.status ?? 'AVAILABLE');
  const [price, setPrice] = useState(initialData ? (initialData.price / 100).toFixed(2) : '');
  const [areaM2, setAreaM2] = useState(initialData?.areaM2?.toString() ?? '');
  const [bedrooms, setBedrooms] = useState(String(initialData?.bedrooms ?? 0));
  const [bathrooms, setBathrooms] = useState(String(initialData?.bathrooms ?? 0));
  const [parkingSpaces, setParkingSpaces] = useState(String(initialData?.parkingSpaces ?? 0));
  const [description, setDescription] = useState(initialData?.description ?? '');
  const [address, setAddress] = useState(initialData?.address ?? '');
  const [neighborhood, setNeighborhood] = useState(initialData?.neighborhood ?? '');
  const [city, setCity] = useState(initialData?.city ?? '');
  const [state, setState] = useState(initialData?.state ?? '');
  const [zipCode, setZipCode] = useState(initialData?.zipCode ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numericPrice = Number(price.replace(',', '.'));
    if (!price.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('Informe um preço válido.');
      return;
    }

    const numericArea = areaM2 === '' ? null : Number(areaM2.replace(',', '.'));
    if (numericArea !== null && (!Number.isFinite(numericArea) || numericArea < 0)) {
      setError('Informe uma área válida.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        propertyType,
        transactionType,
        status,
        price: Math.round(numericPrice * 100),
        areaM2: numericArea,
        bedrooms: Number(bedrooms),
        bathrooms: Number(bathrooms),
        parkingSpaces: Number(parkingSpaces),
        description: optionalText(description),
        address: optionalText(address),
        neighborhood: optionalText(neighborhood),
        city: optionalText(city),
        state: optionalText(state)?.toUpperCase() ?? null,
        zipCode: optionalText(zipCode),
      });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Não foi possível salvar o imóvel.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-6">
      {error && <div role="alert" className="rounded-lg border border-[#f0b8b5] bg-[#fff4f3] p-3 text-sm text-[#93000b]">{error}</div>}

      <section className="grid gap-4 rounded-xl border border-[#e0e3e5] bg-white p-5 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="property-title">Título do anúncio</Label>
          <Input id="property-title" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={120} placeholder="Ex.: Apartamento com varanda no Centro" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-type">Tipo de imóvel</Label>
          <Select id="property-type" value={propertyType} onChange={(event) => setPropertyType(event.target.value as PropertyInput['propertyType'])}>
            {PROPERTY_TYPES.map((value) => <option key={value} value={value}>{PROPERTY_TYPE_LABELS[value]}</option>)}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-transaction">Finalidade</Label>
          <Select id="property-transaction" value={transactionType} onChange={(event) => setTransactionType(event.target.value as PropertyInput['transactionType'])}>
            {PROPERTY_TRANSACTION_TYPES.map((value) => <option key={value} value={value}>{PROPERTY_TRANSACTION_LABELS[value]}</option>)}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-status">Status</Label>
          <Select id="property-status" value={status} onChange={(event) => setStatus(event.target.value as PropertyInput['status'])}>
            {PROPERTY_STATUSES.map((value) => <option key={value} value={value}>{PROPERTY_STATUS_LABELS[value]}</option>)}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-price">Preço (R$)</Label>
          <Input id="property-price" type="number" inputMode="decimal" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-area">Área (m²)</Label>
          <Input id="property-area" type="number" inputMode="decimal" min="0" step="0.01" value={areaM2} onChange={(event) => setAreaM2(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-bedrooms">Quartos</Label>
          <Input id="property-bedrooms" type="number" min="0" max="50" value={bedrooms} onChange={(event) => setBedrooms(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-bathrooms">Banheiros</Label>
          <Input id="property-bathrooms" type="number" min="0" max="50" value={bathrooms} onChange={(event) => setBathrooms(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-parking">Vagas</Label>
          <Input id="property-parking" type="number" min="0" max="50" value={parkingSpaces} onChange={(event) => setParkingSpaces(event.target.value)} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="property-description">Descrição</Label>
          <Textarea id="property-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} rows={4} />
        </div>
      </section>

      <section className="grid gap-4 rounded-xl border border-[#e0e3e5] bg-white p-5 sm:grid-cols-2">
        <h2 className="text-base font-semibold text-[#191c1e] sm:col-span-2">Localização</h2>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="property-address">Endereço</Label>
          <Input id="property-address" value={address} onChange={(event) => setAddress(event.target.value)} maxLength={200} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-neighborhood">Bairro</Label>
          <Input id="property-neighborhood" value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)} maxLength={100} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-city">Cidade</Label>
          <Input id="property-city" value={city} onChange={(event) => setCity(event.target.value)} maxLength={100} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-state">UF</Label>
          <Input id="property-state" value={state} onChange={(event) => setState(event.target.value.toUpperCase())} maxLength={2} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="property-zip">CEP</Label>
          <Input id="property-zip" value={zipCode} onChange={(event) => setZipCode(event.target.value)} maxLength={9} placeholder="00000-000" />
        </div>
      </section>

      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>Cancelar</Button>
        <Button type="submit" disabled={saving} className="bg-[#1d4ed8] text-white hover:bg-[#1e40af]">
          {saving ? 'Salvando...' : initialData ? 'Salvar alterações' : 'Cadastrar imóvel'}
        </Button>
      </div>
    </form>
  );
}
