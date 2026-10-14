import { Role } from '../../users/roles.enum';

export class MerchantMembershipDto {
  idSeller!: string;
  name!: string;
  slug!: string;
  role!: Role;
  isActive!: boolean;
  isCurrent!: boolean;
}