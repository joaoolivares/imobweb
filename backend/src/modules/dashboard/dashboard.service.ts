import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CampaignStatus, LeadStatus, VehicleStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageProvider, STORAGE_PROVIDER } from '../media/storage-provider';
import { CreateLeadDto, CreateSaleDto, UpdateLeadDto } from './dashboard.dto';

const CLOSED_LEAD_STATUSES = [LeadStatus.WON, LeadStatus.LOST];
export type SalesChartRange = 'daily' | 'weekly' | 'monthly' | 'quarterly';

export interface SalesBucket {
  label: string;
  revenue: number;
  salesCount: number;
}

export interface DashboardFeaturedVehicle {
  id: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  modelYear: number;
  mileage: number;
  fuelType: string;
  transmission: string;
  price: number;
  viewCount: number;
  imageUrl: string | null;
  selection: 'VIEWS' | 'RANDOM';
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

function startOfBucket(value: Date, range: SalesChartRange): Date {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  if (range === 'daily') return date;
  if (range === 'weekly') {
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    return date;
  }
  if (range === 'monthly') {
    date.setUTCDate(1);
    return date;
  }
  date.setUTCDate(1);
  date.setUTCMonth(Math.floor(date.getUTCMonth() / 3) * 3);
  return date;
}

function shiftBucket(value: Date, amount: number, range: SalesChartRange): Date {
  const date = new Date(value);
  if (range === 'daily') date.setUTCDate(date.getUTCDate() + amount);
  else if (range === 'weekly') date.setUTCDate(date.getUTCDate() + amount * 7);
  else if (range === 'monthly') date.setUTCMonth(date.getUTCMonth() + amount);
  else date.setUTCMonth(date.getUTCMonth() + amount * 3);
  return date;
}

function bucketLabel(value: Date, range: SalesChartRange): string {
  if (range === 'daily') return value.toLocaleDateString('pt-BR', { timeZone: 'UTC', day: '2-digit', month: '2-digit' });
  if (range === 'weekly') return value.toLocaleDateString('pt-BR', { timeZone: 'UTC', day: '2-digit', month: '2-digit' });
  if (range === 'monthly') return value.toLocaleDateString('pt-BR', { timeZone: 'UTC', month: 'short', year: '2-digit' });
  return `T${Math.floor(value.getUTCMonth() / 3) + 1}/${String(value.getUTCFullYear()).slice(-2)}`;
}

function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export class DashboardOverview {
  stock!: { total: number; available: number; preparing: number; reserved: number };
  campaigns!: { activeCount: number };
  sales!: {
    count: number;
    previousCount: number;
    countChangePercent: number | null;
    averageTicket: number | null;
    averageTicketChangePercent: number | null;
  };
  leads!: { activeCount: number; requiresActionCount: number };
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider
  ) {}

  async getOverview(tenantId: string): Promise<DashboardOverview> {
    const now = new Date();
    const currentMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const previousMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const [available, preparing, reserved, activeCampaignCount, currentSales, previousSales, activeLeadCount, actionLeadCount] = await Promise.all([
      this.prisma.vehicle.count({ where: { tenantId, status: VehicleStatus.AVAILABLE } }),
      this.prisma.vehicle.count({ where: { tenantId, status: VehicleStatus.PREPARING } }),
      this.prisma.vehicle.count({ where: { tenantId, status: VehicleStatus.RESERVED } }),
      this.prisma.campaign.count({
        where: {
          tenantId,
          status: CampaignStatus.PUBLISHED,
          startAt: { lte: now },
          endAt: { gte: now },
        },
      }),
      this.prisma.vehicleSale.findMany({
        where: { tenantId, soldAt: { gte: currentMonthStart, lt: nextMonthStart } },
        select: { amount: true },
      }),
      this.prisma.vehicleSale.findMany({
        where: { tenantId, soldAt: { gte: previousMonthStart, lt: currentMonthStart } },
        select: { amount: true },
      }),
      this.prisma.lead.count({ where: { tenantId, status: { notIn: CLOSED_LEAD_STATUSES } } }),
      this.prisma.lead.count({ where: { tenantId, status: { notIn: CLOSED_LEAD_STATUSES }, needsAction: true } }),
    ]);

    const currentAverage = currentSales.length
      ? currentSales.reduce((sum, sale) => sum + sale.amount, 0) / currentSales.length
      : null;
    const previousAverage = previousSales.length
      ? previousSales.reduce((sum, sale) => sum + sale.amount, 0) / previousSales.length
      : null;

    return {
      stock: { total: available + preparing + reserved, available, preparing, reserved },
      campaigns: { activeCount: activeCampaignCount },
      sales: {
        count: currentSales.length,
        previousCount: previousSales.length,
        countChangePercent: percentChange(currentSales.length, previousSales.length),
        averageTicket: currentAverage === null ? null : Math.round(currentAverage),
        averageTicketChangePercent: currentAverage === null || previousAverage === null
          ? null
          : percentChange(currentAverage, previousAverage),
      },
      leads: { activeCount: activeLeadCount, requiresActionCount: actionLeadCount },
    };
  }

  async getFeaturedVehicles(tenantId: string) {
    const candidates = await this.prisma.vehicle.findMany({
      where: { tenantId, status: { in: [VehicleStatus.AVAILABLE, VehicleStatus.PREPARING, VehicleStatus.RESERVED] } },
      include: {
        media: {
          where: { type: { not: 'DOCUMENT' } },
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          take: 1,
          select: { url: true, storageKey: true },
        },
      },
    });
    const mostViewed = candidates
      .filter(vehicle => vehicle.viewCount > 0)
      .sort((first, second) => second.viewCount - first.viewCount);
    const selected: Array<{ vehicle: (typeof candidates)[number]; selection: 'VIEWS' | 'RANDOM' }> =
      mostViewed.slice(0, 3).map(vehicle => ({ vehicle, selection: 'VIEWS' }));
    const selectedIds = new Set(selected.map(item => item.vehicle.id));
    const randomFill = shuffle(candidates.filter(vehicle => !selectedIds.has(vehicle.id)))
      .slice(0, Math.max(0, 3 - selected.length));
    selected.push(...randomFill.map(vehicle => ({ vehicle, selection: 'RANDOM' as const })));

    return {
      source: mostViewed.length === 0 ? 'RANDOM' : selected.some(item => item.selection === 'RANDOM') ? 'MIXED' : 'VIEWS',
      vehicles: await Promise.all(selected.map(async ({ vehicle, selection }): Promise<DashboardFeaturedVehicle> => {
        const photo = vehicle.media[0];
        const imageUrl = photo
          ? photo.storageKey.startsWith('tenants/') ? await this.storage.getUrl(photo.storageKey) : photo.url
          : null;
        return {
          id: vehicle.id,
          brand: vehicle.brand,
          model: vehicle.model,
          version: vehicle.version,
          year: vehicle.year,
          modelYear: vehicle.modelYear,
          mileage: vehicle.mileage,
          fuelType: vehicle.fuelType,
          transmission: vehicle.transmission,
          price: vehicle.price,
          viewCount: vehicle.viewCount,
          imageUrl,
          selection,
        };
      })),
    };
  }

  async getSalesHistory(tenantId: string, range: SalesChartRange = 'weekly') {
    const now = new Date();
    const bucketCount = range === 'daily' ? 7 : range === 'weekly' ? 8 : range === 'monthly' ? 6 : 4;
    const currentLastBucket = startOfBucket(now, range);
    const currentStarts = Array.from({ length: bucketCount }, (_, index) =>
      shiftBucket(currentLastBucket, index - bucketCount + 1, range)
    );
    const previousStarts = Array.from({ length: bucketCount }, (_, index) =>
      shiftBucket(currentStarts[0], index - bucketCount, range)
    );
    const rangeStart = previousStarts[0];
    const sales = await this.prisma.vehicleSale.findMany({
      where: { tenantId, soldAt: { gte: rangeStart, lt: now } },
      select: { amount: true, soldAt: true },
    });
    const current: SalesBucket[] = currentStarts.map(start => ({ label: bucketLabel(start, range), revenue: 0, salesCount: 0 }));
    const previous: SalesBucket[] = previousStarts.map(start => ({ label: bucketLabel(start, range), revenue: 0, salesCount: 0 }));
    const currentIndex = new Map(currentStarts.map((start, index) => [start.getTime(), index]));
    const previousIndex = new Map(previousStarts.map((start, index) => [start.getTime(), index]));

    for (const sale of sales) {
      const key = startOfBucket(sale.soldAt, range).getTime();
      const currentBucket = currentIndex.get(key);
      const previousBucket = previousIndex.get(key);
      const bucket = currentBucket !== undefined ? current[currentBucket] : previousBucket !== undefined ? previous[previousBucket] : null;
      if (!bucket) continue;
      bucket.revenue += sale.amount;
      bucket.salesCount += 1;
    }

    return {
      range,
      current,
      previous,
      currentRevenue: current.reduce((sum, bucket) => sum + bucket.revenue, 0),
      previousRevenue: previous.reduce((sum, bucket) => sum + bucket.revenue, 0),
      currentSalesCount: current.reduce((sum, bucket) => sum + bucket.salesCount, 0),
      previousSalesCount: previous.reduce((sum, bucket) => sum + bucket.salesCount, 0),
    };
  }

  async listRecentLeads(tenantId: string, limit = 8, includeClosed = false) {
    return this.prisma.lead.findMany({
      where: {
        tenantId,
        ...(includeClosed ? {} : { status: { notIn: CLOSED_LEAD_STATUSES } }),
      },
      orderBy: [{ needsAction: 'desc' }, { createdAt: 'desc' }],
      take: Math.min(Math.max(limit, 1), 100),
      include: { vehicle: { select: { brand: true, model: true, year: true, price: true } } },
    });
  }

  async createLead(tenantId: string, dto: CreateLeadDto) {
    if (dto.vehicleId) await this.ensureVehicle(tenantId, dto.vehicleId);
    return this.prisma.lead.create({
      data: { ...dto, tenantId, source: 'DASHBOARD', status: LeadStatus.NEW, needsAction: true },
      include: { vehicle: { select: { brand: true, model: true, year: true, price: true } } },
    });
  }

  async updateLead(tenantId: string, id: string, dto: UpdateLeadDto) {
    const lead = await this.prisma.lead.findFirst({ where: { id, tenantId } });
    if (!lead) throw new NotFoundException(`Lead with ID ${id} not found`);
    const needsAction = (dto.status === LeadStatus.WON || dto.status === LeadStatus.LOST)
      ? false
      : dto.needsAction;
    return this.prisma.lead.update({
      where: { id },
      data: { ...dto, ...(needsAction !== undefined ? { needsAction } : {}) },
      include: { vehicle: { select: { brand: true, model: true, year: true, price: true } } },
    });
  }

  async recordSale(tenantId: string, dto: CreateSaleDto) {
    const vehicle = await this.ensureVehicle(tenantId, dto.vehicleId);
    if (vehicle.status === VehicleStatus.SOLD || vehicle.status === VehicleStatus.INACTIVE) {
      throw new ConflictException('Only active stock vehicles can be marked as sold');
    }
    const existingSale = await this.prisma.vehicleSale.findUnique({ where: { vehicleId: dto.vehicleId } });
    if (existingSale) throw new ConflictException('A sale is already registered for this vehicle');

    const [sale] = await this.prisma.$transaction([
      this.prisma.vehicleSale.create({ data: { tenantId, vehicleId: dto.vehicleId, amount: dto.amount } }),
      this.prisma.vehicle.update({
        where: { id_tenantId: { id: dto.vehicleId, tenantId } },
        data: { status: VehicleStatus.SOLD },
      }),
    ]);
    return sale;
  }

  private async ensureVehicle(tenantId: string, vehicleId: string) {
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, tenantId } });
    if (!vehicle) throw new NotFoundException(`Vehicle with ID ${vehicleId} not found`);
    return vehicle;
  }
}