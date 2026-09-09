import { MediaType } from '@prisma/client';

export class MediaResponseDto {
  id!: string;
  vehicleId!: string;
  type!: MediaType;
  url!: string;
  storageKey!: string;
  position!: number;
  filename!: string;
  mimeType!: string;
  size!: number;
  width!: number | null;
  height!: number | null;
  createdAt!: Date;
  updatedAt!: Date;
}
