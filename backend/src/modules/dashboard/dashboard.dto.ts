import { Type } from 'class-transformer';
import { IsInt, IsUUID, Min } from 'class-validator';

export class CreateSaleDto {
  @IsUUID(4)
  vehicleId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  amount!: number;
}