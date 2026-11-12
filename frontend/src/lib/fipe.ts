import { FuelType } from '@/modules/vehicles/vehicle.enums';

export interface FipeOption {
  code: string;
  name: string;
}

type AuthFetch = (input: RequestInfo, init?: RequestInit) => Promise<Response>;

const normalize = (value: string) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

export function matchingFipeBrands(options: FipeOption[], brand: string): FipeOption[] {
  const wanted = normalize(brand);
  if (!wanted) return [];
  return options.filter(option => {
    const name = normalize(option.name);
    return name === wanted || name.endsWith(` ${wanted}`) || name.startsWith(`${wanted} `);
  });
}

export function matchingFipeModels(options: FipeOption[], model: string): FipeOption[] {
  const wanted = normalize(model);
  if (!wanted) return [];
  return options.filter(option => {
    const name = normalize(option.name);
    return name === wanted || name.startsWith(`${wanted} `);
  });
}

export function parseFipePrice(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^R\$\s*((?:\d{1,3}(?:\.\d{3})+|\d+)),(\d{2})$/);
  if (!match) return null;
  const cents = Number(`${match[1].replace(/\./g, '')}${match[2]}`);
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function parseFipeFuelType(value: string): FuelType | null {
  const normalized = normalize(value);
  if (normalized.includes('hibrid') || normalized.includes('hybrid')) return FuelType.HYBRID;
  if (normalized.includes('gasolina') && normalized.includes('eletric')) return FuelType.HYBRID;
  if (normalized.includes('gasolina') && (normalized.includes('etanol') || normalized.includes('alcool'))) return FuelType.FLEX;
  if (normalized.includes('eletric')) return FuelType.ELECTRIC;
  if (normalized.includes('flex')) return FuelType.FLEX;
  if (normalized.includes('diesel')) return FuelType.DIESEL;
  if (normalized.includes('gasolina')) return FuelType.GASOLINE;
  if (normalized.includes('etanol') || normalized.includes('alcool')) return FuelType.ETHANOL;
  return null;
}

export function isOutsideFipeRange(price: number, fipe: number): boolean {
  const scaledPrice = BigInt(price) * BigInt(5);
  return scaledPrice < BigInt(fipe) * BigInt(4) || scaledPrice > BigInt(fipe) * BigInt(6);
}

export async function fetchFipeOptions(authFetch: AuthFetch, url: string): Promise<FipeOption[]> {
  const response = await authFetch(url);
  if (!response.ok) throw new Error('Não foi possível consultar a FIPE.');
  const data: unknown = await response.json();
  if (!Array.isArray(data) || !data.every(item =>
    item && typeof item === 'object' && typeof item.code === 'string' && typeof item.name === 'string'
  )) throw new Error('A FIPE retornou opções inválidas.');
  return data;
}

export async function fetchFipePrice(authFetch: AuthFetch, url: string): Promise<number> {
  const response = await authFetch(url);
  if (!response.ok) throw new Error('Não foi possível consultar o preço FIPE.');
  const data: unknown = await response.json();
  const price = data && typeof data === 'object' && 'price' in data ? parseFipePrice(data.price) : null;
  if (price === null) throw new Error('A FIPE retornou um preço inválido.');
  return price;
}
