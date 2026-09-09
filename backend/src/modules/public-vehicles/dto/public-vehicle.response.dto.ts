import { FuelType, TransmissionType, VehicleStatus } from '@prisma/client';

export class PublicVehiclePhotoDto {
  type!: string;
  url!: string;
  position!: number;
  width!: number | null;
  height!: number | null;
}

export class PublicVehicleResponseDto {
  slug!: string;
  brand!: string;
  model!: string;
  version!: string | null;
  year!: number;
  modelYear!: number;
  mileage!: number;
  price!: number;
  description!: string | null;
  status!: VehicleStatus;
  characteristics!: {
    color: string;
    fuelType: FuelType;
    transmission: TransmissionType;
    engine: string | null;
    doors: number | null;
  };
  photos!: PublicVehiclePhotoDto[];
}
