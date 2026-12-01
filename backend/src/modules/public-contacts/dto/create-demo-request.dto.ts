import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateDemoRequestDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  companyName!: string;

  @IsString()
  @Matches(/^\d{14}$/)
  cnpj!: string;

  @IsString()
  @Matches(/^[\d()+.\s-]{8,30}$/)
  phone!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  website?: string;
}
