import { PropertyStatus, PropertyTransactionType, PropertyType } from '@prisma/client';

export class PublicPropertyPhotoDto {
  url!: string;
  position!: number;
  width!: number | null;
  height!: number | null;
}

export class PublicPropertyResponseDto {
  slug!: string;
  title!: string;
  propertyType!: PropertyType;
  transactionType!: PropertyTransactionType;
  status!: PropertyStatus;
  price!: number;
  areaM2!: number | null;
  bedrooms!: number;
  bathrooms!: number;
  parkingSpaces!: number;
  description!: string | null;
  neighborhood!: string | null;
  city!: string | null;
  state!: string | null;
  photos!: PublicPropertyPhotoDto[];
}

export class PaginatedPublicPropertiesDto {
  data!: PublicPropertyResponseDto[];
  page!: number;
  limit!: number;
  total!: number;
  totalPages!: number;
}
