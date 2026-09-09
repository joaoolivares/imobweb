import { CampaignStatus } from '@prisma/client';

export class PublicCampaignVehicleDto {
  slug!: string;
  brand!: string;
  model!: string;
  version!: string | null;
  year!: number;
  mileage!: number;
  price!: number;
  photos!: Array<{ type: string; url: string; position: number }>;
}

export class PublicCampaignResponseDto {
  slug!: string;
  name!: string;
  description!: string | null;
  startAt!: Date;
  endAt!: Date;
  status!: CampaignStatus;
  coverImage!: string | null;
  blocks!: Array<{ type: string; position: number; config: unknown }>;
  vehicles!: PublicCampaignVehicleDto[];
}
