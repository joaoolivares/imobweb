import { LeadsService } from '../src/modules/leads/leads.service';
import { PrismaService } from '../src/database/prisma.service';

describe('chat lead integration', () => {
  it('creates a tenant-scoped chatbot lead and activity under a normalized phone lock', async () => {
    const tx = {
      $queryRaw: jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([]),
      lead: { create: jest.fn().mockResolvedValue({ id: 'lead-1' }), update: jest.fn() },
      leadActivity: { create: jest.fn().mockResolvedValue({ id: 'activity-1' }) },
    };
    const prisma = {
      vehicle: { findFirst: jest.fn() },
      $transaction: jest.fn(async callback => callback(tx)),
    };
    const service = new LeadsService(prisma as unknown as PrismaService);

    await service.upsertFromChat('tenant-1', {
      name: 'João da Silva',
      phone: '(11) 99999-1234',
      email: 'JOAO@example.com',
      summary: 'Busca um veículo seminovo.',
    });

    expect(tx.$queryRaw).toHaveBeenCalledTimes(2);
    expect(tx.lead.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: 'tenant-1',
          source: 'CHATBOT',
          name: 'João da Silva',
          phone: '(11) 99999-1234',
          email: 'joao@example.com',
          message: 'Busca um veículo seminovo.',
        }),
      })
    );
    expect(tx.leadActivity.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: 'tenant-1',
          leadId: 'lead-1',
          content: 'Busca um veículo seminovo.',
        }),
      })
    );
  });

  it('updates the newest lead matching the normalized phone instead of creating another', async () => {
    const tx = {
      $queryRaw: jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([{ id: 'existing-lead' }]),
      lead: {
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({ id: 'existing-lead' }),
      },
      leadActivity: { create: jest.fn().mockResolvedValue({ id: 'activity-1' }) },
    };
    const prisma = {
      vehicle: { findFirst: jest.fn() },
      $transaction: jest.fn(async callback => callback(tx)),
    };
    const service = new LeadsService(prisma as unknown as PrismaService);

    await service.upsertFromChat('tenant-1', {
      name: 'João da Silva',
      phone: '+55 (11) 99999-1234',
    });

    expect(tx.lead.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'existing-lead' },
        data: { name: 'João da Silva' },
      })
    );
    expect(tx.lead.create).not.toHaveBeenCalled();
    expect(tx.leadActivity.create).not.toHaveBeenCalled();
  });
});
