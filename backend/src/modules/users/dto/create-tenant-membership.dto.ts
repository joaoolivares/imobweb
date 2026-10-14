import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum } from 'class-validator';
import { Role } from '../roles.enum';

export class CreateTenantMembershipDto {
  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty({ enum: Role })
  @IsEnum(Role)
  role!: Role;
}