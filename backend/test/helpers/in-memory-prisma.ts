import { randomUUID } from 'crypto';

type UserRecord = {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: string;
  isActive: boolean;
  tenantId: string;
  createdAt: Date;
  updatedAt: Date;
};

type TenantRecord = {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
};

type TenantMembershipRecord = {
  id: string;
  userId: string;
  tenantId: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type VehicleRecord = {
  id: string;
  tenantId: string;
  publicSlug: string;
  status: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  modelYear: number;
  mileage: number;
  color: string;
  fuelType: string;
  transmission: string;
  engine: string | null;
  doors: number | null;
  price: number;
  description: string | null;
  licensePlate: string | null;
  renavam: string | null;
  chassis: string | null;
  createdAt: Date;
  updatedAt: Date;
  viewCount: number;
};

type PropertyRecord = {
  id: string;
  tenantId: string;
  title: string;
  propertyType: string;
  transactionType: string;
  status: string;
  price: number;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
};

type VehicleSaleRecord = {
  id: string;
  tenantId: string;
  vehicleId: string;
  amount: number;
  soldAt: Date;
  createdAt: Date;
};

type LeadRecord = {
  id: string;
  tenantId: string;
  vehicleId: string | null;
  propertyId: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  source: string;
  status: string;
  needsAction: boolean;
  position: number;
  visitAt: Date | null;
  proposalAmount: number | null;
  lostReason: string | null;
  statusChangedAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

type LeadActivityRecord = {
  id: string;
  leadId: string;
  tenantId: string;
  userId: string | null;
  type: string;
  fromStatus: string | null;
  toStatus: string | null;
  content: string | null;
  createdAt: Date;
};

type LeadInclude = {
  vehicle?: { select?: Record<string, boolean> };
  property?: { select?: Record<string, boolean> };
  activities?: unknown;
};

type LeadWhere = {
  tenantId: string;
  source?: string;
  vehicleId?: string;
  propertyId?: string;
  id?: { not?: string };
  status?: string | { notIn?: string[] };
  OR?: Array<Partial<Record<'name' | 'email' | 'phone', { contains: string }>>>;
};

type MediaRecord = {
  id: string;
  tenantId: string;
  vehicleId: string;
  type: string;
  url: string;
  storageKey: string;
  position: number;
  filename: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: Date;
  updatedAt: Date;
};

type CampaignRecord = {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  description: string | null;
  startAt: Date;
  endAt: Date;
  status: string;
  coverImage: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type CampaignVehicleRecord = {
  campaignId: string;
  vehicleId: string;
  tenantId: string;
};

type QrCodeRecord = {
  id: string;
  tenantId: string;
  vehicleId: string | null;
  campaignId: string | null;
  code: string;
  targetType: string;
  scans: number;
  createdAt: Date;
  updatedAt: Date;
};

type VehicleWhere = {
  tenantId?: string;
  id?: string;
  status?: string | { in?: string[] };
  brand?: { contains: string };
  model?: { contains: string };
  publicSlug?: string;
  version?: { contains: string };
  licensePlate?: { contains: string };
  year?: number;
  price?: { gte?: number; lte?: number };
  mileage?: { gte?: number; lte?: number };
  OR?: VehicleWhere[];
};

function matchesVehicle(vehicle: VehicleRecord, where: VehicleWhere): boolean {
  if (where.OR && !where.OR.some(condition => matchesVehicle(vehicle, condition))) {
    return false;
  }
  if (where.tenantId && vehicle.tenantId !== where.tenantId) return false;
  if (where.id && vehicle.id !== where.id) return false;
  if (where.publicSlug && vehicle.publicSlug !== where.publicSlug) return false;
  if (typeof where.status === 'string' && vehicle.status !== where.status) return false;
  if (
    where.status &&
    typeof where.status !== 'string' &&
    where.status.in &&
    !where.status.in.includes(vehicle.status)
  )
    return false;
  if (where.year && vehicle.year !== where.year) return false;
  for (const [field, filter] of [
    ['brand', where.brand],
    ['model', where.model],
    ['version', where.version],
    ['licensePlate', where.licensePlate],
  ] as const) {
    if (filter && !String(vehicle[field]).toLowerCase().includes(filter.contains.toLowerCase())) {
      return false;
    }
  }
  for (const [field, range] of [
    ['price', where.price],
    ['mileage', where.mileage],
  ] as const) {
    if (range && (range.gte !== undefined || range.lte !== undefined)) {
      if (range.gte !== undefined && vehicle[field] < range.gte) return false;
      if (range.lte !== undefined && vehicle[field] > range.lte) return false;
    }
  }
  return true;
}

function pick<T extends Record<string, unknown>>(row: T, select?: Record<string, boolean>) {
  if (!select) {
    return row;
  }

  return Object.fromEntries(Object.entries(row).filter(([key]) => select[key]));
}

export class InMemoryPrisma {
  users: UserRecord[] = [];
  tenants: TenantRecord[] = [];
  tenantMemberships: TenantMembershipRecord[] = [];
  vehicles: VehicleRecord[] = [];
  properties: PropertyRecord[] = [];
  sales: VehicleSaleRecord[] = [];
  leads: LeadRecord[] = [];
  leadActivities: LeadActivityRecord[] = [];
  media: MediaRecord[] = [];
  campaigns: CampaignRecord[] = [];
  campaignVehicles: CampaignVehicleRecord[] = [];
  qrCodes: QrCodeRecord[] = [];

  $transaction = async (operations: Array<Promise<unknown>>) => Promise.all(operations);

  user = {
    findUnique: async ({ where }: { where: { id?: string; email?: string } }) => {
      if (where.id) {
        return this.users.find(user => user.id === where.id) ?? null;
      }
      if (where.email) {
        return this.users.find(user => user.email === where.email) ?? null;
      }
      return null;
    },
    findFirst: async ({ where }: { where: { id?: string; email?: string; tenantId?: string } }) => {
      return (
        this.users.find(user => {
          if (where.id && user.id !== where.id) {
            return false;
          }
          if (where.email && user.email !== where.email) {
            return false;
          }
          if (where.tenantId && user.tenantId !== where.tenantId) {
            return false;
          }
          return true;
        }) ?? null
      );
    },
    findMany: async ({
      where,
      select,
    }: {
      where: { tenantId: string };
      select?: Record<string, boolean>;
    }) => {
      return this.users
        .filter(user => user.tenantId === where.tenantId)
        .map(user => pick(user, select));
    },
    create: async ({
      data,
    }: {
      data: Omit<UserRecord, 'id' | 'createdAt' | 'updatedAt' | 'isActive'> & {
        isActive?: boolean;
      };
    }) => {
      const user: UserRecord = {
        id: randomUUID(),
        ...data,
        isActive: data.isActive ?? true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.users.push(user);
      return user;
    },
    update: async ({
      where,
      data,
      select,
    }: {
      where: { id: string };
      data: Partial<UserRecord>;
      select?: Record<string, boolean>;
    }) => {
      const index = this.users.findIndex(user => user.id === where.id);
      if (index === -1) {
        throw new Error('User not found');
      }

      this.users[index] = {
        ...this.users[index],
        ...data,
        updatedAt: new Date(),
      };
      return pick(this.users[index], select);
    },
    delete: async ({
      where,
      select,
    }: {
      where: { id: string };
      select?: Record<string, boolean>;
    }) => {
      const index = this.users.findIndex(user => user.id === where.id);
      if (index === -1) {
        throw new Error('User not found');
      }

      const [deleted] = this.users.splice(index, 1);
      return pick(deleted, select);
    },
  };

  tenant = {
    findFirst: async () => this.tenants[0] ?? null,
    findUnique: async ({ where }: { where: { id?: string; slug?: string } }) =>
      this.tenants.find(tenant =>
        where.id ? tenant.id === where.id : tenant.slug === where.slug
      ) ?? null,
    create: async ({ data }: { data: { name: string; slug: string } }) => {
      const tenant: TenantRecord = {
        id: randomUUID(),
        name: data.name,
        slug: data.slug,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.tenants.push(tenant);
      return tenant;
    },
  };

  tenantMembership = {
    findUnique: async ({
      where,
    }: {
      where: { userId_tenantId: { userId: string; tenantId: string } };
    }) =>
      this.tenantMemberships.find(
        membership =>
          membership.userId === where.userId_tenantId.userId &&
          membership.tenantId === where.userId_tenantId.tenantId
      ) ?? null,
    findMany: async ({
      where,
    }: {
      where: { userId?: string; tenantId?: string; isActive?: boolean };
      include?: unknown;
      orderBy?: unknown;
    }) =>
      this.tenantMemberships
        .filter(
          membership =>
            (!where.userId || membership.userId === where.userId) &&
            (!where.tenantId || membership.tenantId === where.tenantId) &&
            (where.isActive === undefined || membership.isActive === where.isActive)
        )
        .map(membership => ({
          ...membership,
          tenant: this.tenants.find(tenant => tenant.id === membership.tenantId) ?? null,
        })),
    create: async ({
      data,
    }: {
      data: Omit<TenantMembershipRecord, 'id' | 'createdAt' | 'updatedAt'>;
    }) => {
      const existing = this.tenantMemberships.find(
        membership => membership.userId === data.userId && membership.tenantId === data.tenantId
      );
      if (existing) throw new Error('Duplicate tenant membership');
      const membership: TenantMembershipRecord = {
        id: randomUUID(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.tenantMemberships.push(membership);
      return membership;
    },
    update: async ({
      where,
      data,
    }: {
      where: { userId_tenantId: { userId: string; tenantId: string } };
      data: Partial<TenantMembershipRecord>;
    }) => {
      const index = this.tenantMemberships.findIndex(
        membership =>
          membership.userId === where.userId_tenantId.userId &&
          membership.tenantId === where.userId_tenantId.tenantId
      );
      if (index === -1) throw new Error('Tenant membership not found');
      this.tenantMemberships[index] = {
        ...this.tenantMemberships[index],
        ...data,
        updatedAt: new Date(),
      };
      return this.tenantMemberships[index];
    },
    delete: async ({
      where,
    }: {
      where: { userId_tenantId: { userId: string; tenantId: string } };
    }) => {
      const index = this.tenantMemberships.findIndex(
        membership =>
          membership.userId === where.userId_tenantId.userId &&
          membership.tenantId === where.userId_tenantId.tenantId
      );
      if (index === -1) throw new Error('Tenant membership not found');
      const [membership] = this.tenantMemberships.splice(index, 1);
      return membership;
    },
  };

  vehicle = {
    create: async ({
      data,
    }: {
      data: Omit<VehicleRecord, 'id' | 'createdAt' | 'updatedAt' | 'viewCount'> & {
        viewCount?: number;
      };
    }) => {
      const vehicle: VehicleRecord = {
        id: randomUUID(),
        ...data,
        viewCount: data.viewCount ?? 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.vehicles.push(vehicle);
      return vehicle;
    },
    findFirst: async ({
      where,
      select,
      include,
    }: {
      where: VehicleWhere;
      select?: {
        media?: { where?: { type?: { not?: string } } };
      } & Record<string, boolean | object>;
      include?: { media?: boolean | { select?: Record<string, boolean> } };
    }) => {
      const vehicle = this.vehicles.find(item => matchesVehicle(item, where));
      if (!vehicle) return null;
      if (!select) {
        return include?.media
          ? {
              ...vehicle,
              media: this.media.filter(
                media => media.vehicleId === vehicle.id && media.tenantId === vehicle.tenantId
              ),
            }
          : vehicle;
      }

      const selected = Object.fromEntries(
        Object.keys(select)
          .filter(key => key !== 'media' && select[key] === true)
          .map(key => [key, vehicle[key as keyof VehicleRecord]])
      ) as Record<string, unknown>;
      if (select.media) {
        const mediaQuery = select.media as { where?: { type?: { not?: string } } };
        selected.media = this.media
          .filter(
            media =>
              media.vehicleId === vehicle.id &&
              media.tenantId === vehicle.tenantId &&
              mediaQuery.where?.type?.not !== media.type
          )
          .sort((left, right) => left.position - right.position)
          .map(media => ({
            type: media.type,
            storageKey: media.storageKey,
            position: media.position,
            width: media.width,
            height: media.height,
          }));
      }
      return selected;
    },
    findMany: async ({
      where,
      orderBy,
      skip,
      take,
      include,
    }: {
      where: VehicleWhere;
      orderBy?: Record<string, 'asc' | 'desc'>;
      skip?: number;
      take?: number;
      include?: { media?: boolean | { select?: Record<string, boolean> } };
    }) => {
      const vehicles = this.vehicles.filter(vehicle => matchesVehicle(vehicle, where));
      const [field, direction] = Object.entries(orderBy ?? { createdAt: 'desc' })[0] as [
        keyof VehicleRecord,
        'asc' | 'desc',
      ];
      vehicles.sort((left, right) => {
        const comparison = left[field] < right[field] ? -1 : left[field] > right[field] ? 1 : 0;
        return direction === 'asc' ? comparison : -comparison;
      });
      return vehicles.slice(skip ?? 0, (skip ?? 0) + (take ?? vehicles.length)).map(vehicle =>
        include?.media
          ? {
              ...vehicle,
              media: this.media.filter(
                media => media.vehicleId === vehicle.id && media.tenantId === vehicle.tenantId
              ),
            }
          : vehicle
      );
    },
    count: async ({ where }: { where: VehicleWhere }) =>
      this.vehicles.filter(vehicle => matchesVehicle(vehicle, where)).length,
    update: async ({
      where,
      data,
    }: {
      where: { id_tenantId: { id: string; tenantId: string } };
      data: Omit<Partial<VehicleRecord>, 'viewCount'> & {
        viewCount?: number | { increment: number };
      };
    }) => {
      const index = this.vehicles.findIndex(
        vehicle =>
          vehicle.id === where.id_tenantId.id && vehicle.tenantId === where.id_tenantId.tenantId
      );
      if (index === -1) throw new Error('Vehicle not found');
      const viewCount =
        typeof data.viewCount === 'object' && data.viewCount !== null
          ? this.vehicles[index].viewCount + data.viewCount.increment
          : (data.viewCount ?? this.vehicles[index].viewCount);
      this.vehicles[index] = { ...this.vehicles[index], ...data, viewCount, updatedAt: new Date() };
      return this.vehicles[index];
    },
    delete: async ({ where }: { where: { id_tenantId: { id: string; tenantId: string } } }) => {
      const index = this.vehicles.findIndex(
        vehicle =>
          vehicle.id === where.id_tenantId.id && vehicle.tenantId === where.id_tenantId.tenantId
      );
      if (index === -1) throw new Error('Vehicle not found');
      const [vehicle] = this.vehicles.splice(index, 1);
      return vehicle;
    },
  };

  property = {
    findFirst: async ({
      where,
    }: {
      where: { id?: string; tenantId?: string; publicSlug?: string };
    }) =>
      this.properties.find(
        property =>
          (!where.id || property.id === where.id) &&
          (!where.tenantId || property.tenantId === where.tenantId)
      ) ?? null,
  };

  vehicleSale = {
    create: async ({
      data,
    }: {
      data: Omit<VehicleSaleRecord, 'id' | 'createdAt' | 'soldAt'> & { soldAt?: Date };
    }) => {
      const sale: VehicleSaleRecord = {
        id: randomUUID(),
        soldAt: data.soldAt ?? new Date(),
        createdAt: new Date(),
        ...data,
      };
      this.sales.push(sale);
      return sale;
    },
    findUnique: async ({ where }: { where: { vehicleId: string } }) =>
      this.sales.find(sale => sale.vehicleId === where.vehicleId) ?? null,
    findMany: async ({
      where,
      select,
    }: {
      where: { tenantId: string; soldAt?: { gte?: Date; lt?: Date } };
      select?: Record<string, boolean>;
    }) =>
      this.sales
        .filter(
          sale =>
            sale.tenantId === where.tenantId &&
            (!where.soldAt?.gte || sale.soldAt >= where.soldAt.gte) &&
            (!where.soldAt?.lt || sale.soldAt < where.soldAt.lt)
        )
        .map(sale => pick(sale, select)),
  };

  lead = {
    create: async ({
      data,
      include,
    }: {
      data: Partial<LeadRecord> & Pick<LeadRecord, 'tenantId' | 'name' | 'status'>;
      include?: LeadInclude;
    }) => {
      const now = new Date();
      const lead = {
        id: randomUUID(),
        vehicleId: null,
        propertyId: null,
        phone: null,
        email: null,
        message: null,
        source: 'DASHBOARD',
        needsAction: true,
        position: 0,
        visitAt: null,
        proposalAmount: null,
        lostReason: null,
        statusChangedAt: now,
        ...data,
        createdAt: now,
        updatedAt: now,
      } as LeadRecord;
      this.leads.push(lead);
      return this.withLeadRelations(lead, include);
    },
    count: async ({
      where,
    }: {
      where: { tenantId: string; needsAction?: boolean; status?: { notIn?: string[] } };
    }) =>
      this.leads.filter(
        lead =>
          lead.tenantId === where.tenantId &&
          (where.needsAction === undefined || lead.needsAction === where.needsAction) &&
          (!where.status?.notIn || !where.status.notIn.includes(lead.status))
      ).length,
    findFirst: async ({
      where,
      include,
    }: {
      where: { id: string; tenantId: string };
      include?: LeadInclude;
    }) => {
      const lead = this.leads.find(
        item => item.id === where.id && item.tenantId === where.tenantId
      );
      return lead ? this.withLeadRelations(lead, include) : null;
    },
    findMany: async ({
      where,
      orderBy,
      take,
      include,
      select,
    }: {
      where: LeadWhere;
      orderBy?: Array<Partial<Record<'needsAction' | 'createdAt' | 'position', 'asc' | 'desc'>>>;
      take?: number;
      include?: LeadInclude;
      select?: Record<string, boolean>;
    }) => {
      const matches = (value: string | null, filter: { contains: string }) =>
        !!value && value.toLowerCase().includes(filter.contains.toLowerCase());
      const sorters = orderBy ?? [];
      const leads = this.leads
        .filter(
          lead =>
            lead.tenantId === where.tenantId &&
            (where.source === undefined || lead.source === where.source) &&
            (where.vehicleId === undefined || lead.vehicleId === where.vehicleId) &&
            (where.propertyId === undefined || lead.propertyId === where.propertyId) &&
            (where.id?.not === undefined || lead.id !== where.id.not) &&
            (!where.status ||
              (typeof where.status === 'string'
                ? lead.status === where.status
                : !where.status.notIn || !where.status.notIn.includes(lead.status))) &&
            (!where.OR ||
              where.OR.some(
                condition =>
                  (condition.name && matches(lead.name, condition.name)) ||
                  (condition.email && matches(lead.email, condition.email)) ||
                  (condition.phone && matches(lead.phone, condition.phone))
              ))
        )
        .sort((left, right) => {
          for (const sorter of sorters) {
            const direction = (value: number) =>
              Object.values(sorter)[0] === 'desc' ? -value : value;
            if ('needsAction' in sorter && left.needsAction !== right.needsAction) {
              return direction(Number(left.needsAction) - Number(right.needsAction));
            }
            if ('position' in sorter && left.position !== right.position) {
              return direction(left.position - right.position);
            }
            if ('createdAt' in sorter && left.createdAt.getTime() !== right.createdAt.getTime()) {
              return direction(left.createdAt.getTime() - right.createdAt.getTime());
            }
          }
          return 0;
        })
        .slice(0, take ?? this.leads.length);
      return leads.map(lead =>
        select ? pick(lead, select) : this.withLeadRelations(lead, include)
      );
    },
    update: async ({ where, data }: { where: { id: string }; data: Partial<LeadRecord> }) => {
      const index = this.leads.findIndex(lead => lead.id === where.id);
      if (index < 0) throw new Error('Lead not found');
      this.leads[index] = { ...this.leads[index], ...data, updatedAt: new Date() };
      return this.leads[index];
    },
    updateMany: async ({
      where,
      data,
    }: {
      where: { tenantId: string; propertyId?: string };
      data: Partial<LeadRecord>;
    }) => {
      const matches = this.leads.filter(
        lead =>
          lead.tenantId === where.tenantId &&
          (where.propertyId === undefined || lead.propertyId === where.propertyId)
      );
      matches.forEach(lead => Object.assign(lead, data, { updatedAt: new Date() }));
      return { count: matches.length };
    },
  };

  leadActivity = {
    create: async ({
      data,
    }: {
      data: Partial<LeadActivityRecord> & Pick<LeadActivityRecord, 'leadId' | 'tenantId' | 'type'>;
    }) => {
      const activity = {
        id: randomUUID(),
        userId: null,
        fromStatus: null,
        toStatus: null,
        content: null,
        ...data,
        createdAt: new Date(),
      } as LeadActivityRecord;
      this.leadActivities.push(activity);
      return activity;
    },
  };

  private withLeadRelations(lead: LeadRecord, include?: LeadInclude) {
    const result: Record<string, unknown> = { ...lead };
    if (include?.vehicle) {
      const vehicle = lead.vehicleId
        ? this.vehicles.find(item => item.id === lead.vehicleId && item.tenantId === lead.tenantId)
        : undefined;
      result.vehicle = vehicle ? pick(vehicle, include.vehicle.select) : null;
    } else if (include) {
      result.vehicle = null;
    }
    if (include?.property) {
      const property = lead.propertyId
        ? this.properties.find(
            item => item.id === lead.propertyId && item.tenantId === lead.tenantId
          )
        : undefined;
      result.property = property ? pick(property, include.property.select) : null;
    } else if (include) {
      result.property = null;
    }
    if (include?.activities) {
      result.activities = this.leadActivities
        .filter(activity => activity.leadId === lead.id)
        .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
    }
    return result;
  }

  vehicleMedia = {
    create: async ({ data }: { data: Omit<MediaRecord, 'id' | 'createdAt' | 'updatedAt'> }) => {
      const media: MediaRecord = {
        id: randomUUID(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.media.push(media);
      return media;
    },
    findFirst: async ({ where }: { where: Partial<MediaRecord> }) =>
      this.media.find(
        media =>
          (!where.id || media.id === where.id) &&
          (!where.tenantId || media.tenantId === where.tenantId) &&
          (!where.vehicleId || media.vehicleId === where.vehicleId)
      ) ?? null,
    findMany: async ({ where }: { where: { tenantId: string; vehicleId: string } }) =>
      this.media
        .filter(media => media.tenantId === where.tenantId && media.vehicleId === where.vehicleId)
        .sort((left, right) => left.position - right.position),
    update: async ({
      where,
      data,
    }: {
      where: { id_tenantId: { id: string; tenantId: string } };
      data: Partial<MediaRecord>;
    }) => {
      const index = this.media.findIndex(
        media => media.id === where.id_tenantId.id && media.tenantId === where.id_tenantId.tenantId
      );
      if (index === -1) throw new Error('Media not found');
      this.media[index] = { ...this.media[index], ...data, updatedAt: new Date() };
      return this.media[index];
    },
    delete: async ({ where }: { where: { id_tenantId: { id: string; tenantId: string } } }) => {
      const index = this.media.findIndex(
        media => media.id === where.id_tenantId.id && media.tenantId === where.id_tenantId.tenantId
      );
      if (index === -1) throw new Error('Media not found');
      const [media] = this.media.splice(index, 1);
      return media;
    },
  };

  campaign = {
    count: async ({
      where,
    }: {
      where: {
        tenantId: string;
        status?: string;
        startAt?: { lte?: Date };
        endAt?: { gte?: Date };
      };
    }) =>
      this.campaigns.filter(
        campaign =>
          campaign.tenantId === where.tenantId &&
          (!where.status || campaign.status === where.status) &&
          (!where.startAt?.lte || campaign.startAt <= where.startAt.lte) &&
          (!where.endAt?.gte || campaign.endAt >= where.endAt.gte)
      ).length,
    findMany: async ({ where }: { where: { tenantId: string } }) =>
      this.campaigns
        .filter(campaign => campaign.tenantId === where.tenantId)
        .map(campaign => this.withCampaignVehicles(campaign)),
    findFirst: async ({
      where,
      include,
    }: {
      where: { id?: string; tenantId?: string; slug?: string; status?: string };
      include?: { vehicles?: unknown; blocks?: unknown };
    }) => {
      const campaign = this.campaigns.find(
        item =>
          (!where.id || item.id === where.id) &&
          (!where.tenantId || item.tenantId === where.tenantId) &&
          (!where.slug || item.slug === where.slug) &&
          (!where.status || item.status === where.status)
      );
      if (!campaign) return null;
      return this.withCampaignVehicles(campaign, include?.vehicles);
    },
    create: async ({ data }: { data: Omit<CampaignRecord, 'id' | 'createdAt' | 'updatedAt'> }) => {
      const campaign: CampaignRecord = {
        id: randomUUID(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.campaigns.push(campaign);
      return this.withCampaignVehicles(campaign);
    },
    update: async ({
      where,
      data,
    }: {
      where: { id_tenantId: { id: string; tenantId: string } };
      data: Partial<CampaignRecord>;
    }) => {
      const index = this.campaigns.findIndex(
        campaign =>
          campaign.id === where.id_tenantId.id && campaign.tenantId === where.id_tenantId.tenantId
      );
      if (index === -1) throw new Error('Campaign not found');
      this.campaigns[index] = { ...this.campaigns[index], ...data, updatedAt: new Date() };
      return this.withCampaignVehicles(this.campaigns[index]);
    },
    delete: async ({ where }: { where: { id_tenantId: { id: string; tenantId: string } } }) => {
      const index = this.campaigns.findIndex(
        campaign =>
          campaign.id === where.id_tenantId.id && campaign.tenantId === where.id_tenantId.tenantId
      );
      if (index === -1) throw new Error('Campaign not found');
      const [campaign] = this.campaigns.splice(index, 1);
      this.campaignVehicles = this.campaignVehicles.filter(link => link.campaignId !== campaign.id);
      return this.withCampaignVehicles(campaign);
    },
  };

  campaignVehicle = {
    create: async ({ data }: { data: CampaignVehicleRecord }) => {
      if (
        this.campaignVehicles.some(
          link => link.campaignId === data.campaignId && link.vehicleId === data.vehicleId
        )
      ) {
        throw new Error('Duplicate campaign vehicle');
      }
      this.campaignVehicles.push(data);
      return data;
    },
    delete: async ({
      where,
    }: {
      where: { campaignId_vehicleId: { campaignId: string; vehicleId: string } };
    }) => {
      const index = this.campaignVehicles.findIndex(
        link =>
          link.campaignId === where.campaignId_vehicleId.campaignId &&
          link.vehicleId === where.campaignId_vehicleId.vehicleId
      );
      if (index === -1) throw new Error('Campaign vehicle not found');
      const [link] = this.campaignVehicles.splice(index, 1);
      return link;
    },
  };

  qrCode = {
    upsert: async ({
      where,
      create,
      update,
    }: {
      where: { vehicleId?: string; campaignId?: string };
      create: Omit<QrCodeRecord, 'id' | 'scans' | 'createdAt' | 'updatedAt'>;
      update: Partial<QrCodeRecord>;
    }) => {
      const index = this.qrCodes.findIndex(
        qr =>
          (where.vehicleId && qr.vehicleId === where.vehicleId) ||
          (where.campaignId && qr.campaignId === where.campaignId)
      );
      if (index >= 0) {
        this.qrCodes[index] = { ...this.qrCodes[index], ...update, updatedAt: new Date() };
        return this.qrCodes[index];
      }
      const qrCode: QrCodeRecord = {
        id: randomUUID(),
        ...create,
        scans: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.qrCodes.push(qrCode);
      return qrCode;
    },
  };

  private withCampaignVehicles(campaign: CampaignRecord, vehiclesInclude?: unknown) {
    const links = this.campaignVehicles.filter(link => link.campaignId === campaign.id);
    const vehicles = links
      .map(link => this.vehicles.find(vehicle => vehicle.id === link.vehicleId))
      .filter((vehicle): vehicle is VehicleRecord => Boolean(vehicle))
      .filter(vehicle => {
        const include = vehiclesInclude as
          { where?: { vehicle?: { status?: string } } } | undefined;
        return include?.where?.vehicle?.status
          ? vehicle.status === include.where.vehicle.status
          : true;
      })
      .map(vehicle => ({
        vehicle: { ...vehicle, media: this.media.filter(media => media.vehicleId === vehicle.id) },
      }));
    return { ...campaign, vehicles, blocks: [] };
  }
}
