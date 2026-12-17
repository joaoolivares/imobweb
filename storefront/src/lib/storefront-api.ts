import { headers } from 'next/headers';
import type { Metadata } from 'next';
import type {
  StorefrontLayout,
  StorefrontProperty,
  StorefrontVehicle,
} from '@/components/storefront-ui';

const API_BASE_URL = (process.env.STOREFRONT_API_URL || 'http://localhost:3001').replace(/\/$/, '');

export interface StorefrontData {
  store: StorefrontLayout;
  vehicles: StorefrontVehicle[];
}

export interface StorefrontVehicleData {
  store: StorefrontLayout;
  vehicle: StorefrontVehicle;
  relatedVehicles: StorefrontVehicle[];
}

export interface StorefrontPropertyFilters {
  page?: number;
  limit?: number;
  propertyType?: StorefrontProperty['propertyType'];
  transactionType?: StorefrontProperty['transactionType'];
  city?: string;
  neighborhood?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  minBedrooms?: number;
  minArea?: number;
  maxArea?: number;
}

export interface StorefrontPropertyListData {
  data: StorefrontProperty[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface StorefrontPropertyData {
  store: StorefrontLayout;
  property: StorefrontProperty;
  relatedProperties: StorefrontProperty[];
}

async function fetchPublic<T>(path: string): Promise<{ response: Response; data: T | null }> {
  const response = await fetch(`${API_BASE_URL}${path}`, { cache: 'no-store' });
  if (!response.ok) return { response, data: null };
  return { response, data: await response.json() as T };
}

export async function getStoreMetadata(identifier: string | null): Promise<Metadata> {
  if (!identifier) return { title: 'Vitrine', description: 'Encontre imóveis disponíveis.' };
  const { data } = await fetchPublic<StorefrontLayout>(
    `/public/merchants/${encodeURIComponent(identifier)}/layout`
  ).catch(() => ({ data: null }));
  if (!data) return { title: 'Vitrine' };
  const seoTitle = (data.seo as { title?: unknown } | null)?.title;
  const seoDescription = (data.seo as { description?: unknown } | null)?.description;
  return {
    title: typeof seoTitle === 'string' && seoTitle.trim() ? seoTitle : data.displayName,
    description:
      typeof seoDescription === 'string' && seoDescription.trim()
        ? seoDescription
        : `Imóveis disponíveis em ${data.displayName}.`,
    ...(data.branding.faviconUrl ? { icons: { icon: data.branding.faviconUrl } } : {}),
  };
}

export async function getStorefrontLayout(identifier: string): Promise<StorefrontLayout | null> {
  const result = await fetchPublic<StorefrontLayout>(
    `/public/merchants/${encodeURIComponent(identifier)}/layout`
  );
  if (result.response.status === 404) return null;
  if (!result.response.ok || !result.data) {
    throw new Error(`Não foi possível carregar a identidade da imobiliária (HTTP ${result.response.status}).`);
  }
  return result.data;
}

export async function getStorefrontProperties(
  identifier: string,
  filters: StorefrontPropertyFilters = {}
): Promise<StorefrontPropertyListData> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const queryString = search.toString();
  const query = queryString ? `?${queryString}` : '';
  const result = await fetchPublic<StorefrontPropertyListData>(
    `/public/merchants/${encodeURIComponent(identifier)}/properties${query}`
  );
  if (!result.response.ok || !result.data) {
    throw new Error(`Não foi possível carregar os imóveis públicos (HTTP ${result.response.status}).`);
  }
  return result.data;
}

export async function getStorefrontPropertyData(
  identifier: string,
  propertySlug: string
): Promise<StorefrontPropertyData | null> {
  const encodedIdentifier = encodeURIComponent(identifier);
  const encodedSlug = encodeURIComponent(propertySlug);
  const [store, propertyResult, relatedProperties] = await Promise.all([
    getStorefrontLayout(identifier),
    fetchPublic<StorefrontProperty>(
      `/public/merchants/${encodedIdentifier}/properties/${encodedSlug}`
    ),
    getStorefrontProperties(identifier, { limit: 12 }),
  ]);
  if (!store) return null;
  if (propertyResult.response.status === 404) return null;
  if (!propertyResult.response.ok || !propertyResult.data) {
    throw new Error(`Não foi possível carregar o imóvel público (HTTP ${propertyResult.response.status}).`);
  }

  const related = relatedProperties.data
    .filter(property => property.slug !== propertyResult.data?.slug)
    .sort((first, second) =>
      Number(second.city === propertyResult.data?.city)
      + Number(second.propertyType === propertyResult.data?.propertyType)
      - Number(first.city === propertyResult.data?.city)
      - Number(first.propertyType === propertyResult.data?.propertyType)
    )
    .slice(0, 3);

  return { store, property: propertyResult.data, relatedProperties: related };
}

export async function getStorefrontPropertyMetadata(
  identifier: string,
  propertySlug: string
): Promise<Metadata> {
  const [store, propertyResult] = await Promise.all([
    getStorefrontLayout(identifier),
    fetchPublic<StorefrontProperty>(
      `/public/merchants/${encodeURIComponent(identifier)}/properties/${encodeURIComponent(propertySlug)}`
    ),
  ]);
  if (!store || propertyResult.response.status === 404) {
    return getStoreMetadata(identifier);
  }
  if (!propertyResult.response.ok || !propertyResult.data) {
    throw new Error(`Não foi possível carregar os metadados do imóvel (HTTP ${propertyResult.response.status}).`);
  }

  const property = propertyResult.data;
  return {
    title: `${property.title} | ${store.displayName}`,
    description:
      property.description?.trim().slice(0, 160)
      || `${property.title} em ${[property.neighborhood, property.city, property.state].filter(Boolean).join(' - ')}.`,
    ...(store.branding.faviconUrl ? { icons: { icon: store.branding.faviconUrl } } : {}),
  };
}

export async function getStorefrontData(identifier: string): Promise<StorefrontData | null> {
  const encodedIdentifier = encodeURIComponent(identifier);
  const layoutResult = await fetchPublic<StorefrontLayout>(`/public/merchants/${encodedIdentifier}/layout`);
  if (layoutResult.response.status === 404) return null;
  if (!layoutResult.response.ok || !layoutResult.data) {
    throw new Error(`Não foi possível carregar a identidade da revenda (HTTP ${layoutResult.response.status}).`);
  }

  const vehiclesResult = await fetchPublic<StorefrontVehicle[]>(`/public/merchants/${encodedIdentifier}/vehicles`);
  if (!vehiclesResult.response.ok || !vehiclesResult.data) {
    throw new Error('Não foi possível carregar o estoque público.');
  }

  return { store: layoutResult.data, vehicles: vehiclesResult.data };
}

export async function getStorefrontVehicleData(
  identifier: string,
  vehicleSlug: string
): Promise<StorefrontVehicleData | null> {
  const encodedIdentifier = encodeURIComponent(identifier);
  const encodedSlug = encodeURIComponent(vehicleSlug);
  const [layoutResult, vehicleResult, inventoryResult] = await Promise.all([
    fetchPublic<StorefrontLayout>(`/public/merchants/${encodedIdentifier}/layout`),
    fetchPublic<StorefrontVehicle>(`/public/merchants/${encodedIdentifier}/vehicles/${encodedSlug}`),
    fetchPublic<StorefrontVehicle[]>(`/public/merchants/${encodedIdentifier}/vehicles`),
  ]);
  if (layoutResult.response.status === 404) return null;
  if (!layoutResult.response.ok || !layoutResult.data) {
    throw new Error(`Não foi possível carregar a identidade da revenda (HTTP ${layoutResult.response.status}).`);
  }
  if (vehicleResult.response.status === 404) return null;
  if (!vehicleResult.response.ok || !vehicleResult.data) {
    throw new Error('Não foi possível carregar os dados do veículo.');
  }

  const relatedVehicles = (inventoryResult.data ?? [])
    .filter(vehicle => vehicle.slug !== vehicleResult.data?.slug)
    .sort((first, second) => {
      const firstSimilarity = Number(first.brand === vehicleResult.data?.brand)
        + Number(first.characteristics.fuelType === vehicleResult.data?.characteristics.fuelType);
      const secondSimilarity = Number(second.brand === vehicleResult.data?.brand)
        + Number(second.characteristics.fuelType === vehicleResult.data?.characteristics.fuelType);
      return secondSimilarity - firstSimilarity
        || Math.abs(first.price - vehicleResult.data!.price) - Math.abs(second.price - vehicleResult.data!.price);
    })
    .slice(0, 3);

  return { store: layoutResult.data, vehicle: vehicleResult.data, relatedVehicles };
}

export async function getStorefrontIdentifierFromRequest(): Promise<string | null> {
  const requestHeaders = await headers();
  const forwardedHost = requestHeaders.get('x-forwarded-host')?.split(',')[0].trim();
  const rawHost = forwardedHost || requestHeaders.get('host') || '';
  const host = rawHost.startsWith('[')
    ? rawHost.slice(1, rawHost.indexOf(']'))
    : rawHost.split(':')[0];
  const normalizedHost = host.trim().toLowerCase();

  if (!normalizedHost || normalizedHost === 'localhost' || normalizedHost === '127.0.0.1' || normalizedHost === '::1') {
    return null;
  }

  return normalizedHost;
}
