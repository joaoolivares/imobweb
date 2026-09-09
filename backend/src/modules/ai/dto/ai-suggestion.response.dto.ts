import { AiSuggestionKind, AiSuggestionStatus } from '@prisma/client';

export class AiSuggestionResponseDto {
  id!: string;
  vehicleId!: string;
  kind!: AiSuggestionKind;
  status!: AiSuggestionStatus;
  result!: unknown;
  provider!: string;
  createdAt!: Date;
  reviewedAt!: Date | null;
}
