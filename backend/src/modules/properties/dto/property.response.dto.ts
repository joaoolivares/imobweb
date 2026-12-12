import { PropertyStatus, PropertyTransactionType, PropertyType } from '@prisma/client';
import { PropertyMediaResponseDto } from '../../media/dto/property-media.response.dto';

export class PropertyResponseDto {
  id!: string;
  tenantId!: string;
  publicSlug!: string;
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
  address!: string | null;
  neighborhood!: string | null;
  city!: string | null;
  state!: string | null;
  zipCode!: string | null;
  media!: PropertyMediaResponseDto[];
  createdAt!: Date;
  updatedAt!: Date;
}

export class PaginatedPropertiesDto {
  data!: PropertyResponseDto[];
  page!: number;
  limit!: number;
  total!: number;
  totalPages!: number;
}
