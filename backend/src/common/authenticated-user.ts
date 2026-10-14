import { Role } from '../modules/users/roles.enum';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  tenantId: string;
  idSeller: string;
}
