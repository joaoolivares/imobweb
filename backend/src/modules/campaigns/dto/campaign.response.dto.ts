import { CampaignStatus } from '@prisma/client';

export class CampaignVehicleResponseDto {
  id!: string;
  publicSlug!: string;
  brand!: string;
  model!: string;
  version!: string | null;
  year!: number;
  mileage!: number;
  price!: number;
}

export class CampaignResponseDto {
  id!: string;
  tenantId!: string;
  name!: string;
  slug!: string;
  description!: string | null;
  startAt!: Date;
  endAt!: Date;
  status!: CampaignStatus;
  coverImage!: string | null;
  createdAt!: Date;
  updatedAt!: Date;
  vehicles!: CampaignVehicleResponseDto[];
}
