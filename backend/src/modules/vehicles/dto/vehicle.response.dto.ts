import { FuelType, TransmissionType } from '../vehicle.enums';
import { VehicleStatus } from '../vehicle-status.enum';

export class VehicleResponseDto {
  id!: string;
  publicSlug!: string;
  tenantId!: string;
  status!: VehicleStatus;
  brand!: string;
  model!: string;
  version!: string | null;
  year!: number;
  modelYear!: number;
  mileage!: number;
  color!: string;
  fuelType!: FuelType;
  transmission!: TransmissionType;
  engine!: string | null;
  doors!: number | null;
  price!: number;
  description!: string | null;
  licensePlate!: string | null;
  renavam!: string | null;
  chassis!: string | null;
  createdAt!: Date;
  updatedAt!: Date;
  /** URLs of uploaded media (photos) */
  mediaUrls: string[] = [];
}

export class PaginatedVehiclesDto {
  data!: VehicleResponseDto[];
  page!: number;
  limit!: number;
  total!: number;
  totalPages!: number;
}
