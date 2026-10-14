import { Role } from '../roles.enum';

export class UserResponseDto {
  id!: string;
  email!: string;
  name!: string;
  role!: Role;
  tenantId!: string;
  createdAt!: Date;
  updatedAt!: Date;
  isActive!: boolean;
}
