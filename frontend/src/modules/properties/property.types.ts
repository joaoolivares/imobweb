export const PROPERTY_TYPES = ['APARTMENT', 'HOUSE', 'LAND', 'COMMERCIAL', 'RURAL', 'OTHER'] as const;
export const PROPERTY_TRANSACTION_TYPES = ['SALE', 'RENT'] as const;
export const PROPERTY_STATUSES = ['AVAILABLE', 'RESERVED', 'RENTED', 'SOLD', 'INACTIVE'] as const;

export const PROPERTY_TYPE_LABELS = {
  APARTMENT: 'Apartamento',
  HOUSE: 'Casa',
  LAND: 'Terreno',
  COMMERCIAL: 'Comercial',
  RURAL: 'Rural',
  OTHER: 'Outro',
} as const;

export const PROPERTY_TRANSACTION_LABELS = {
  SALE: 'Venda',
  RENT: 'Aluguel',
} as const;

export const PROPERTY_STATUS_LABELS = {
  AVAILABLE: 'Disponível',
  RESERVED: 'Reservado',
  RENTED: 'Alugado',
  SOLD: 'Vendido',
  INACTIVE: 'Inativo',
} as const;

export type PropertyType = typeof PROPERTY_TYPES[number];
export type PropertyTransactionType = typeof PROPERTY_TRANSACTION_TYPES[number];
export type PropertyStatus = typeof PROPERTY_STATUSES[number];

export interface PropertyPhotoData {
  id: string;
  propertyId: string;
  url: string;
  position: number;
  filename: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyData {
  id: string;
  tenantId: string;
  publicSlug: string;
  title: string;
  propertyType: PropertyType;
  transactionType: PropertyTransactionType;
  status: PropertyStatus;
  price: number;
  areaM2: number | null;
  bedrooms: number;
  bathrooms: number;
  parkingSpaces: number;
  description: string | null;
  address: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  media: PropertyPhotoData[];
  createdAt: string;
  updatedAt: string;
}

export type PropertyInput = Omit<
  PropertyData,
  'id' | 'tenantId' | 'publicSlug' | 'media' | 'createdAt' | 'updatedAt'
>;

export interface PaginatedProperties {
  data: PropertyData[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
