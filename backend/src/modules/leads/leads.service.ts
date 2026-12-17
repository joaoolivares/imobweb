import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LeadActivityType, LeadStatus, Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../../common/authenticated-user';
import { PrismaService } from '../../database/prisma.service';
import { Role } from '../users/roles.enum';
import { CreateLeadDto, MoveLeadDto, UpdateLeadDto } from './leads.dto';

export const LEAD_PIPELINE: LeadStatus[] = [
  LeadStatus.NEW,
  LeadStatus.FIRST_CONTACT,
  LeadStatus.NEGOTIATING,
  LeadStatus.VISIT_SCHEDULED,
  LeadStatus.PROPOSAL_SENT,
  LeadStatus.WON,
  LeadStatus.LOST,
];

const CLOSED_STATUSES: LeadStatus[] = [LeadStatus.WON, LeadStatus.LOST];
const BOARD_LIMIT = 1000;
const VEHICLE_SELECT = { brand: true, model: true, year: true, price: true };
const PROPERTY_SELECT = {
  title: true,
  propertyType: true,
  transactionType: true,
  status: true,
  price: true,
  neighborhood: true,
  city: true,
  state: true,
};

export interface LeadBoardFilters {
  search?: string;
  source?: string;
  vehicleId?: string;
  propertyId?: string;
}

export interface ChatLeadInput {
  name: string;
  phone: string;
  email?: string;
  vehicleId?: string;
  summary?: string;
}

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  async listRecent(tenantId: string, limit = 8, includeClosed = false) {
    return this.prisma.lead.findMany({
      where: {
        tenantId,
        ...(includeClosed ? {} : { status: { notIn: CLOSED_STATUSES } }),
      },
      orderBy: [{ needsAction: 'desc' }, { createdAt: 'desc' }],
      take: Math.min(Math.max(limit, 1), 100),
      include: {
        vehicle: { select: VEHICLE_SELECT },
        property: { select: PROPERTY_SELECT },
      },
    });
  }

  async getBoard(tenantId: string, filters: LeadBoardFilters = {}) {
    const search = filters.search?.trim();
    const leads = await this.prisma.lead.findMany({
      where: {
        tenantId,
        ...(filters.source ? { source: filters.source } : {}),
        ...(filters.vehicleId ? { vehicleId: filters.vehicleId } : {}),
        ...(filters.propertyId ? { propertyId: filters.propertyId } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      take: BOARD_LIMIT,
      include: {
        vehicle: { select: VEHICLE_SELECT },
        property: { select: PROPERTY_SELECT },
      },
    });

    const now = Date.now();
    const cards = leads.map(lead => ({
      ...lead,
      needsAction:
        lead.needsAction ||
        (lead.status === LeadStatus.VISIT_SCHEDULED &&
          !!lead.visitAt &&
          lead.visitAt.getTime() < now),
    }));

    return {
      columns: LEAD_PIPELINE.map(status => {
        const columnLeads = cards.filter(lead => lead.status === status);
        return {
          status,
          count: columnLeads.length,
          totalAmount: columnLeads.reduce((sum, lead) => sum + (lead.proposalAmount ?? 0), 0),
          leads: columnLeads,
        };
      }),
    };
  }

  async getById(tenantId: string, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, tenantId },
      include: {
        vehicle: { select: VEHICLE_SELECT },
        property: { select: PROPERTY_SELECT },
        activities: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!lead) throw new NotFoundException(`Lead with ID ${id} not found`);
    return lead;
  }

  async create(tenantId: string, dto: CreateLeadDto) {
    if (dto.vehicleId) await this.ensureVehicle(tenantId, dto.vehicleId);
    if (dto.propertyId) await this.ensureProperty(tenantId, dto.propertyId);
    return this.prisma.lead.create({
      data: {
        ...dto,
        tenantId,
        source: 'DASHBOARD',
        status: LeadStatus.NEW,
        needsAction: true,
        position: LeadsService.topPosition(),
      },
      include: {
        vehicle: { select: VEHICLE_SELECT },
        property: { select: PROPERTY_SELECT },
      },
    });
  }

  async update(user: AuthenticatedUser, id: string, dto: UpdateLeadDto) {
    const lead = await this.findOwned(user.tenantId, id);
    if (dto.vehicleId) await this.ensureVehicle(user.tenantId, dto.vehicleId);
    if (dto.propertyId) await this.ensureProperty(user.tenantId, dto.propertyId);

    const { status, visitAt, proposalAmount, lostReason, needsAction, ...details } = dto;
    if (status && status !== lead.status) {
      await this.applyMove(user, lead, { status, visitAt, proposalAmount, lostReason }, details);
      return this.getById(user.tenantId, id);
    }

    return this.prisma.lead.update({
      where: { id },
      data: {
        ...details,
        ...(needsAction !== undefined ? { needsAction } : {}),
        ...(visitAt ? { visitAt: new Date(visitAt) } : {}),
        ...(proposalAmount !== undefined ? { proposalAmount } : {}),
        ...(lostReason !== undefined ? { lostReason } : {}),
      },
      include: {
        vehicle: { select: VEHICLE_SELECT },
        property: { select: PROPERTY_SELECT },
      },
    });
  }

  async move(user: AuthenticatedUser, id: string, dto: MoveLeadDto) {
    const lead = await this.findOwned(user.tenantId, id);
    await this.applyMove(user, lead, dto);
    return this.getById(user.tenantId, id);
  }

  async addNote(user: AuthenticatedUser, id: string, content: string) {
    await this.findOwned(user.tenantId, id);
    return this.prisma.leadActivity.create({
      data: {
        leadId: id,
        tenantId: user.tenantId,
        userId: user.id,
        type: LeadActivityType.NOTE,
        content: content.trim(),
      },
    });
  }

  async upsertFromChat(tenantId: string, input: ChatLeadInput) {
    const phone = input.phone.replace(/\D/g, '');
    if (phone.length < 10 || phone.length > 15) {
      throw new BadRequestException('A valid phone number is required');
    }
    if (input.vehicleId) await this.ensureVehicle(tenantId, input.vehicleId);

    return this.prisma.$transaction(async tx => {
      await tx.$queryRaw`
        SELECT pg_advisory_xact_lock(hashtext(${tenantId}), hashtext(${phone}))
      `;
      const matches = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id"
        FROM "Lead"
        WHERE "tenantId" = ${tenantId}
          AND regexp_replace(COALESCE("phone", ''), '[^0-9]', '', 'g') = ${phone}
        ORDER BY "updatedAt" DESC
        LIMIT 1
        FOR UPDATE
      `;
      const summary = input.summary?.trim().slice(0, 2000) || undefined;
      const details = {
        name: input.name.trim(),
        ...(input.email ? { email: input.email.trim().toLowerCase() } : {}),
        ...(input.vehicleId ? { vehicleId: input.vehicleId } : {}),
        ...(summary ? { message: summary } : {}),
      };

      const lead = matches[0]
        ? await tx.lead.update({
            where: { id: matches[0].id },
            data: details,
          })
        : await tx.lead.create({
            data: {
              tenantId,
              ...details,
              phone: input.phone.trim(),
              source: 'CHATBOT',
              status: LeadStatus.NEW,
              needsAction: true,
              position: LeadsService.topPosition(),
            },
          });

      if (summary) {
        await tx.leadActivity.create({
          data: {
            leadId: lead.id,
            tenantId,
            type: LeadActivityType.NOTE,
            content: summary,
          },
        });
      }
      return lead;
    });
  }

  private async applyMove(
    user: AuthenticatedUser,
    lead: { id: string; status: LeadStatus; visitAt: Date | null; position: number },
    dto: Omit<MoveLeadDto, 'position'> & { position?: number },
    details: Prisma.LeadUncheckedUpdateInput = {}
  ) {
    const statusChanged = dto.status !== lead.status;

    if (
      statusChanged &&
      CLOSED_STATUSES.includes(lead.status) &&
      ![Role.OWNER, Role.ADMIN].includes(user.role)
    ) {
      throw new ForbiddenException('Only owners and admins can reopen a closed lead');
    }

    const visitAt = dto.visitAt ? new Date(dto.visitAt) : undefined;
    if (statusChanged && dto.status === LeadStatus.VISIT_SCHEDULED && !visitAt && !lead.visitAt) {
      throw new BadRequestException('visitAt is required to schedule a visit');
    }
    const lostReason = dto.lostReason?.trim();
    if (statusChanged && dto.status === LeadStatus.LOST && !lostReason) {
      throw new BadRequestException('lostReason is required to mark a lead as lost');
    }

    const siblings = await this.prisma.lead.findMany({
      where: { tenantId: user.tenantId, status: dto.status, id: { not: lead.id } },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      select: { position: true },
    });
    const position = LeadsService.computePosition(
      siblings.map(sibling => sibling.position),
      dto.position ?? 0
    );

    const effectiveVisitAt = visitAt ?? lead.visitAt;
    const needsAction =
      dto.status === LeadStatus.NEW ||
      (dto.status === LeadStatus.VISIT_SCHEDULED &&
        !!effectiveVisitAt &&
        effectiveVisitAt.getTime() < Date.now());

    const update = this.prisma.lead.update({
      where: { id: lead.id },
      data: {
        ...details,
        status: dto.status,
        position,
        needsAction: CLOSED_STATUSES.includes(dto.status) ? false : needsAction,
        ...(visitAt ? { visitAt } : {}),
        ...(dto.proposalAmount !== undefined ? { proposalAmount: dto.proposalAmount } : {}),
        ...(dto.status === LeadStatus.LOST
          ? { lostReason }
          : statusChanged
            ? { lostReason: null }
            : {}),
        ...(statusChanged ? { statusChangedAt: new Date() } : {}),
      },
    });

    if (!statusChanged) {
      await update;
      return;
    }

    await this.prisma.$transaction([
      update,
      this.prisma.leadActivity.create({
        data: {
          leadId: lead.id,
          tenantId: user.tenantId,
          userId: user.id,
          type: LeadActivityType.STATUS_CHANGE,
          fromStatus: lead.status,
          toStatus: dto.status,
          content: dto.status === LeadStatus.LOST ? lostReason : null,
        },
      }),
    ]);
  }

  // Lower positions render first; new leads go to the top of their column.
  static topPosition() {
    return -Date.now();
  }

  static computePosition(siblings: number[], index: number) {
    if (!siblings.length) return 0;
    const target = Math.min(Math.max(index, 0), siblings.length);
    if (target === 0) return siblings[0] - 1;
    if (target === siblings.length) return siblings[siblings.length - 1] + 1;
    return (siblings[target - 1] + siblings[target]) / 2;
  }

  private async findOwned(tenantId: string, id: string) {
    const lead = await this.prisma.lead.findFirst({ where: { id, tenantId } });
    if (!lead) throw new NotFoundException(`Lead with ID ${id} not found`);
    return lead;
  }

  private async ensureVehicle(tenantId: string, vehicleId: string) {
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, tenantId } });
    if (!vehicle) throw new NotFoundException(`Vehicle with ID ${vehicleId} not found`);
    return vehicle;
  }

  private async ensureProperty(tenantId: string, propertyId: string) {
    const property = await this.prisma.property.findFirst({ where: { id: propertyId, tenantId } });
    if (!property) throw new NotFoundException(`Property with ID ${propertyId} not found`);
    return property;
  }
}
