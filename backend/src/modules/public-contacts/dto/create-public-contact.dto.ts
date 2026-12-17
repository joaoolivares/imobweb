import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreatePublicContactDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @IsString()
  @MinLength(5)
  @MaxLength(3000)
  message!: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  vehicleSlug?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  propertySlug?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  website?: string;
}
