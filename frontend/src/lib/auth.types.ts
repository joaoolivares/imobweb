export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string;
  idSeller: string;
  idSeller: string;
}

export interface MerchantMembershipDto {
  idSeller: string;
  name: string;
  slug: string;
  role: string;
  isActive: boolean;
  isCurrent: boolean;
}