import { IsUUID } from 'class-validator';

export class AddCampaignVehicleDto {
  @IsUUID()
  vehicleId!: string;
}
