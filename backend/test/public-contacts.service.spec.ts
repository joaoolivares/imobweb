import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../src/database/prisma.service';
import { PublicContactMailerService } from '../src/modules/public-contacts/public-contact-mailer.service';
import { PublicContactsService } from '../src/modules/public-contacts/public-contacts.service';

describe('PublicContactsService', () => {
  const tenant = {
    id: 'tenant-1',
    name: 'Tenant One',
    settings: { displayName: 'Loja Um', contactEmail: 'contato@loja.com.br' },
    users: [{ email: 'owner@loja.com.br' }],
  };
  const vehicle = { id: 'vehicle-1', brand: 'Honda', model: 'Civic', year: 2024, price: 15000000 };
  const property = {
    id: 'property-1',
    title: 'Apartamento Centro',
    propertyType: 'APARTMENT',
    transactionType: 'SALE',
    price: 25000000,
  };
  const contact = {
    name: 'Pessoa Visitante',
    email: 'visitante@example.com',
    phone: '(11) 99999-1234',
    message: 'Gostaria de saber mais sobre este veículo.',
    vehicleSlug: 'civic-2024',
  };

  let tenantFindFirst: jest.Mock;
  let vehicleFindFirst: jest.Mock;
  let propertyFindFirst: jest.Mock;
  let leadCreate: jest.Mock;
  let sendContactNotification: jest.Mock;
  let service: PublicContactsService;

  beforeEach(() => {
    tenantFindFirst = jest.fn().mockResolvedValue(tenant);
    vehicleFindFirst = jest.fn().mockResolvedValue(vehicle);
    propertyFindFirst = jest.fn().mockResolvedValue(property);
    leadCreate = jest.fn().mockResolvedValue({ id: 'lead-1' });
    sendContactNotification = jest.fn().mockResolvedValue('sent');
    const prisma = {
      tenant: { findFirst: tenantFindFirst },
      vehicle: { findFirst: vehicleFindFirst },
      property: { findFirst: propertyFindFirst },
      lead: { create: leadCreate },
    } as unknown as PrismaService;
    const mailer = { sendContactNotification } as unknown as PublicContactMailerService;
    service = new PublicContactsService(prisma, mailer);
  });

  it('saves a tenant-scoped contact lead and emails the registered store address', async () => {
    const result = await service.create('LOJA-UM', contact);

    expect(tenantFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { OR: [{ slug: 'loja-um' }, { settings: { customDomain: 'loja-um' } }] },
      })
    );
    expect(vehicleFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: tenant.id, publicSlug: contact.vehicleSlug, status: 'AVAILABLE' },
      })
    );
    expect(leadCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: tenant.id,
          vehicleId: vehicle.id,
          email: contact.email,
          source: 'WEBSITE_CONTACT',
          status: 'NEW',
          needsAction: true,
        }),
      })
    );
    expect(sendContactNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'contato@loja.com.br',
        replyTo: contact.email,
        vehicle,
      })
    );
    expect(result).toEqual({ accepted: true, leadId: 'lead-1', emailStatus: 'sent' });
  });

  it('falls back to the tenant owner email and keeps the lead when email is unavailable', async () => {
    tenantFindFirst.mockResolvedValue({
      ...tenant,
      settings: { ...tenant.settings, contactEmail: null },
    });
    sendContactNotification.mockResolvedValue('not_configured');

    const result = await service.create('loja-um', { ...contact, vehicleSlug: undefined });

    expect(leadCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: tenant.id,
          vehicleId: undefined,
          source: 'WEBSITE_CONTACT',
        }),
      })
    );
    expect(sendContactNotification).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'owner@loja.com.br' })
    );
    expect(result.emailStatus).toBe('not_configured');
  });

  it('does not create a lead for a submitted honeypot field', async () => {
    await expect(
      service.create('loja-um', { ...contact, website: 'https://spam.example' })
    ).resolves.toEqual({
      accepted: true,
      leadId: null,
      emailStatus: 'not_configured',
    });

    expect(tenantFindFirst).not.toHaveBeenCalled();
    expect(leadCreate).not.toHaveBeenCalled();
    expect(sendContactNotification).not.toHaveBeenCalled();
  });

  it('limits public submissions per store and client IP', async () => {
    const request = { ...contact, vehicleSlug: undefined };
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await service.create('loja-um', request, '203.0.113.25');
    }

    await expect(service.create('loja-um', request, '203.0.113.25')).rejects.toMatchObject({
      status: 429,
    });
    expect(leadCreate).toHaveBeenCalledTimes(10);
  });

  it('rejects a vehicle that does not belong to this tenant or is unavailable', async () => {
    vehicleFindFirst.mockResolvedValue(null);

    await expect(service.create('loja-um', contact)).rejects.toBeInstanceOf(NotFoundException);
    expect(leadCreate).not.toHaveBeenCalled();
    expect(sendContactNotification).not.toHaveBeenCalled();
  });

  it('saves a tenant-scoped property inquiry and includes the property in the notification', async () => {
    const propertyContact = {
      ...contact,
      message: 'Gostaria de agendar uma visita.',
      vehicleSlug: undefined,
      propertySlug: 'apartamento-centro',
    };

    await service.create('loja-um', propertyContact);

    expect(propertyFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          tenantId: tenant.id,
          publicSlug: propertyContact.propertySlug,
          status: 'AVAILABLE',
        },
      })
    );
    expect(leadCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: tenant.id,
          propertyId: property.id,
          source: 'WEBSITE_CONTACT',
        }),
      })
    );
    expect(sendContactNotification).toHaveBeenCalledWith(
      expect.objectContaining({ property, vehicle: undefined })
    );
  });

  it('rejects a property that is unavailable or not in the requested tenant', async () => {
    propertyFindFirst.mockResolvedValue(null);

    await expect(
      service.create('loja-um', {
        ...contact,
        vehicleSlug: undefined,
        propertySlug: 'private-home',
      })
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(leadCreate).not.toHaveBeenCalled();
    expect(sendContactNotification).not.toHaveBeenCalled();
  });

  it('does not allow public contacts to link both a vehicle and a property', async () => {
    await expect(
      service.create('loja-um', { ...contact, propertySlug: 'apartamento-centro' })
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(vehicleFindFirst).not.toHaveBeenCalled();
    expect(propertyFindFirst).not.toHaveBeenCalled();
    expect(leadCreate).not.toHaveBeenCalled();
  });
});
