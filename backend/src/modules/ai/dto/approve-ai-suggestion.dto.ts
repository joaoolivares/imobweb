import { IsBoolean, IsIn, IsOptional } from 'class-validator';

export class ApproveAiSuggestionDto {
  @IsIn(['brand', 'model', 'version', 'color', 'fuelType', 'transmission', 'description'])
  field!: string;

  @IsBoolean()
  @IsOptional()
  overrideConfirmed = false;
}
