import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class SwitchMerchantDto {
  @ApiProperty({ description: 'UUID da revenda (Tenant.id / idSeller)' })
  @IsUUID()
  idSeller!: string;
}