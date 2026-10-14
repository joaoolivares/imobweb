export class PublicVehicleResponseDto {
  id!: string;
  publicSlug!: string;
  brand!: string;
  model!: string;
  version!: string | null;
  year!: number;
  modelYear!: number;
  mileage!: number;
  fuelType!: string;
  transmission!: string;
  engine!: string | null;
  doors!: number | null;
  price!: number;
  description!: string | null;
  mediaUrls!: string[];
}
