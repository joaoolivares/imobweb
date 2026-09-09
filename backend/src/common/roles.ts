import { ForbiddenException } from '@nestjs/common';
import { Role } from '../modules/users/roles.enum';

const ROLE_RANK: Record<Role, number> = {
  [Role.SELLER]: 1,
  [Role.MANAGER]: 2,
  [Role.ADMIN]: 3,
  [Role.OWNER]: 4,
};

export function assertCanAssignRole(actorRole: Role, targetRole: Role) {
  if (actorRole === Role.OWNER) {
    return;
  }

  if (ROLE_RANK[targetRole] >= ROLE_RANK[actorRole]) {
    throw new ForbiddenException('Cannot assign a role equal or higher than your own');
  }
}
