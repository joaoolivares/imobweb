import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LeadStatus, Prisma, PropertyStatus, VehicleStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreatePublicContactDto } from './dto/create-public-contact.dto';
import { ContactEmailResult, PublicContactMailerService } from './public-contact-mailer.service';

@Injectable()
export class PublicContactsService {
  private readonly rateLimitWindowMs = 10 * 60 * 1000;
  private readonly rateLimitMaxAttempts = 10;
  private readonly attemptsByStoreAndIp = new Map<
    string,
    { attempts: number; expiresAt: number }
  >();

  constructor(
    private prisma: PrismaService,
    private mailer: PublicContactMailerService
  ) {}

  async create(identifier: string, dto: CreatePublicContactDto, clientIp = 'unknown') {
    if (dto.website?.trim()) {
      return { accepted: true, leadId: null, emailStatus: 'not_configured' as ContactEmailResult };
    }
    if (dto.vehicleSlug && dto.propertySlug) {
      throw new BadRequestException('A contact can be linked to either a vehicle or a property.');
    }

    const normalizedIdentifier = identifier.trim().toLowerCase();
    const tenant = await this.prisma.tenant.findFirst({
      where: {
        OR: [{ slug: normalizedIdentifier }, { settings: { customDomain: normalizedIdentifier } }],
      },
      select: {
        id: true,
        name: true,
        settings: { select: { displayName: true, contactEmail: true } },
        users: {
          where: { isActive: true, role: { in: ['OWNER', 'ADMIN'] } },
          orderBy: { createdAt: 'asc' },
          take: 1,
          select: { email: true },
        },
      },
    });
    if (!tenant) throw new NotFoundException('Store not found');

    this.consumeRateLimit(`${tenant.id}:${clientIp || 'unknown'}`);

    let vehicle: { id: string; brand: string; model: string; year: number; price: number } | null =
      null;
    let property: {
      id: string;
      title: string;
      propertyType: string;
      transactionType: string;
      price: number;
    } | null = null;
    if (dto.vehicleSlug) {
      vehicle = await this.prisma.vehicle.findFirst({
        where: {
          tenantId: tenant.id,
          publicSlug: dto.vehicleSlug,
          status: VehicleStatus.AVAILABLE,
        },
        select: { id: true, brand: true, model: true, year: true, price: true },
      });
      if (!vehicle) throw new NotFoundException('Vehicle not found in this store');
    }
    if (dto.propertySlug) {
      property = await this.prisma.property.findFirst({
        where: {
          tenantId: tenant.id,
          publicSlug: dto.propertySlug,
          status: PropertyStatus.AVAILABLE,
        },
        select: {
          id: true,
          title: true,
          propertyType: true,
          transactionType: true,
          price: true,
        },
      });
      if (!property) throw new NotFoundException('Property not found in this store');
    }

    const lead = await this.prisma.lead.create({
      data: {
        tenantId: tenant.id,
        vehicleId: vehicle?.id,
        propertyId: property?.id,
        name: dto.name.trim(),
        email: dto.email.trim().toLowerCase(),
        phone: dto.phone?.trim() || null,
        message: dto.message.trim(),
        source: 'WEBSITE_CONTACT',
        status: LeadStatus.NEW,
        needsAction: true,
        position: -Date.now(),
      } satisfies Prisma.LeadUncheckedCreateInput,
      select: { id: true },
    });

    const recipient = tenant.settings?.contactEmail || tenant.users[0]?.email;
    const emailStatus = recipient
      ? await this.mailer.sendContactNotification({
          to: recipient,
          replyTo: dto.email.trim().toLowerCase(),
          storeName: tenant.settings?.displayName || tenant.name,
          senderName: dto.name.trim(),
          senderPhone: dto.phone?.trim(),
          message: dto.message.trim(),
          vehicle: vehicle ?? undefined,
          property: property ?? undefined,
        })
      : 'not_configured';

    return { accepted: true, leadId: lead.id, emailStatus };
  }

  private consumeRateLimit(key: string) {
    const now = Date.now();
    const current = this.attemptsByStoreAndIp.get(key);
    if (!current || current.expiresAt <= now) {
      this.attemptsByStoreAndIp.set(key, { attempts: 1, expiresAt: now + this.rateLimitWindowMs });
      return;
    }

    if (current.attempts >= this.rateLimitMaxAttempts) {
      throw new HttpException(
        'Muitas mensagens enviadas. Tente novamente mais tarde.',
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    current.attempts += 1;
    if (this.attemptsByStoreAndIp.size > 5000) {
      for (const [attemptKey, attempt] of this.attemptsByStoreAndIp) {
        if (attempt.expiresAt <= now) this.attemptsByStoreAndIp.delete(attemptKey);
      }
    }
  }
}
