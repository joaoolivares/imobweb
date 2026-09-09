import { QrCodeTarget } from '@prisma/client';

export class QrCodeResponseDto {
  id!: string;
  targetType!: QrCodeTarget;
  url!: string;
  imageDataUrl!: string;
  createdAt!: Date;
  updatedAt!: Date;
}
