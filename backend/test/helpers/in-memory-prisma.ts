import { randomUUID } from 'crypto';

type UserRecord = {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: string;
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
  status?: string;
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
  if (where.status && vehicle.status !== where.status) return false;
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
  vehicles: VehicleRecord[] = [];
  media: MediaRecord[] = [];
  campaigns: CampaignRecord[] = [];
  campaignVehicles: CampaignVehicleRecord[] = [];
  qrCodes: QrCodeRecord[] = [];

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
    create: async ({ data }: { data: Omit<UserRecord, 'id' | 'createdAt' | 'updatedAt'> }) => {
      const user: UserRecord = {
        id: randomUUID(),
        ...data,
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

  vehicle = {
    create: async ({ data }: { data: Omit<VehicleRecord, 'id' | 'createdAt' | 'updatedAt'> }) => {
      const vehicle: VehicleRecord = {
        id: randomUUID(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.vehicles.push(vehicle);
      return vehicle;
    },
    findFirst: async ({
      where,
      select,
    }: {
      where: VehicleWhere;
      select?: {
        media?: { where?: { type?: { not?: string } } };
      } & Record<string, boolean | object>;
    }) => {
      const vehicle = this.vehicles.find(item => matchesVehicle(item, where));
      if (!vehicle || !select) return vehicle ?? null;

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
    }: {
      where: VehicleWhere;
      orderBy?: Record<string, 'asc' | 'desc'>;
      skip?: number;
      take?: number;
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
      return vehicles.slice(skip ?? 0, (skip ?? 0) + (take ?? vehicles.length));
    },
    count: async ({ where }: { where: VehicleWhere }) =>
      this.vehicles.filter(vehicle => matchesVehicle(vehicle, where)).length,
    update: async ({
      where,
      data,
    }: {
      where: { id_tenantId: { id: string; tenantId: string } };
      data: Partial<VehicleRecord>;
    }) => {
      const index = this.vehicles.findIndex(
        vehicle =>
          vehicle.id === where.id_tenantId.id && vehicle.tenantId === where.id_tenantId.tenantId
      );
      if (index === -1) throw new Error('Vehicle not found');
      this.vehicles[index] = { ...this.vehicles[index], ...data, updatedAt: new Date() };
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
