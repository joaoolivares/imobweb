export class PropertyMediaResponseDto {
  id!: string;
  propertyId!: string;
  url!: string;
  position!: number;
  filename!: string;
  mimeType!: string;
  size!: number;
  width!: number | null;
  height!: number | null;
  createdAt!: Date;
  updatedAt!: Date;
}
