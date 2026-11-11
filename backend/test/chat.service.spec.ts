import { ChatConversationStatus, ChatMessageAuthor } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../src/database/prisma.service';
import { LeadsService } from '../src/modules/leads/leads.service';
import { PublicVehiclesService } from '../src/modules/public-vehicles/public-vehicles.service';
import { ChatAIProvider, ChatCompletionMessage } from '../src/modules/chat/chat-ai-provider';
import { ChatService } from '../src/modules/chat/chat.service';
import { Role } from '../src/modules/users/roles.enum';

describe('ChatService', () => {
  const tenant = {
    id: 'tenant-1',
    name: 'Dealer One',
    settings: {
      displayName: 'Loja Um',
      customDomain: 'loja-um.example',
      description: null,
      phone: null,
      whatsapp: null,
      address: null,
      storefrontContent: null,
    },
  };
  const conversation = {
    id: 'conversation-1',
    tenantId: tenant.id,
    sessionIdHash: '',
    status: ChatConversationStatus.ACTIVE,
    processingMessageId: null,
    processingStartedAt: null,
  };

  let prisma: Record<string, any>;
  let provider: ChatAIProvider;
  let service: ChatService;
  let storedMessages: Array<Record<string, any>>;
  let transactionConversationCreate: jest.Mock;

  function makeProvider(complete: jest.Mock): ChatAIProvider {
    return { name: 'test-provider', complete } as ChatAIProvider;
  }

  beforeEach(() => {
    storedMessages = [];
    transactionConversationCreate = jest.fn().mockResolvedValue(conversation);
    const tx = {
      chatConversation: {
        create: transactionConversationCreate,
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      chatRateLimitBucket: { deleteMany: jest.fn().mockResolvedValue({ count: 2 }) },
      chatMessage: {
        create: jest.fn(async ({ data }) => {
          const created = {
            id: `message-${storedMessages.length + 1}`,
            ...data,
            createdAt: new Date(),
          };
          storedMessages.push(created);
          return created;
        }),
      },
    };
    prisma = {
      tenant: { findFirst: jest.fn().mockResolvedValue(tenant) },
      chatConversation: {
        create: jest.fn().mockResolvedValue(conversation),
        findUnique: jest.fn().mockResolvedValue(conversation),
        findFirst: jest.fn().mockResolvedValue(conversation),
        findMany: jest.fn().mockResolvedValue([]),
        deleteMany: tx.chatConversation.deleteMany,
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      chatRateLimitBucket: tx.chatRateLimitBucket,
      chatMessage: {
        create: tx.chatMessage.create,
        findFirst: jest.fn(async ({ where }) => {
          if (where.clientMessageId) {
            return (
              storedMessages.find(message => message.clientMessageId === where.clientMessageId) ??
              null
            );
          }
          if (where.replyToMessageId) {
            return (
              storedMessages.find(message => message.replyToMessageId === where.replyToMessageId) ??
              null
            );
          }
          return null;
        }),
        findMany: jest.fn(async ({ take }) => storedMessages.slice(-take).reverse()),
      },
      vehicle: { findFirst: jest.fn() },
      $queryRaw: jest.fn().mockResolvedValue([{ requestCount: 1 }]),
      $transaction: jest.fn(async callback => callback(tx)),
    };
    provider = makeProvider(
      jest.fn().mockResolvedValue({
        responseId: 'response-1',
        message: { role: 'assistant', content: 'Posso ajudar com o estoque.' },
        promptTokens: 20,
        completionTokens: 8,
      })
    );
    const config = {
      get: jest.fn((key: string) =>
        key === 'NODE_ENV'
          ? 'production'
          : key === 'CORS_ORIGIN'
            ? 'https://autocarro-54by.onrender.com'
            : undefined
      ),
    } as unknown as ConfigService;
    service = new ChatService(
      prisma as unknown as PrismaService,
      config,
      provider,
      {
        searchAvailableForChat: jest.fn(),
        findAvailableBySlugForChat: jest.fn(),
      } as unknown as PublicVehiclesService,
      { upsertFromChat: jest.fn() } as unknown as LeadsService
    );
  });

  it('creates a session with an opaque token and stores only its hash', async () => {
    const result = await service.createSession('loja-um', 'https://loja-um.example');

    expect(result.sessionToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(transactionConversationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: tenant.id,
          sessionIdHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        }),
      })
    );
    expect(transactionConversationCreate.mock.calls[0][0].data.sessionIdHash).not.toBe(
      result.sessionToken
    );
  });

  it('allows the configured storefront origin to access a tenant preview chat', async () => {
    await expect(
      service.createSession('loja-um', 'https://autocarro-54by.onrender.com')
    ).resolves.toMatchObject({ status: ChatConversationStatus.ACTIVE });
  });

  it('returns tenant-scoped conversation history for a valid session token', async () => {
    const session = await service.createSession('loja-um', 'https://loja-um.example');

    const history = await service.getMessages(
      'loja-um',
      'https://loja-um.example',
      `Bearer ${session.sessionToken}`
    );

    expect(history).toMatchObject({
      conversationId: conversation.id,
      status: ChatConversationStatus.ACTIVE,
      messages: [
        {
          author: ChatMessageAuthor.SYSTEM,
          content: session.welcomeMessage,
          vehicles: [],
        },
      ],
    });
    expect(prisma.chatMessage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: tenant.id, conversationId: conversation.id },
        take: 50,
      })
    );
  });

  it('rejects a session request from an origin not configured for the tenant', async () => {
    await expect(
      service.createSession('loja-um', 'https://attacker.example')
    ).rejects.toMatchObject({ status: 403 });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('deletes only the conversation matching the tenant and opaque session token', async () => {
    const result = await service.deleteSession(
      'loja-um',
      'https://loja-um.example',
      `Bearer ${'d'.repeat(43)}`
    );

    expect(result).toEqual({ deleted: true });
    expect(prisma.chatConversation.deleteMany).toHaveBeenCalledWith({
      where: {
        id: conversation.id,
        tenantId: tenant.id,
      },
    });
    expect(prisma.chatRateLimitBucket.deleteMany).toHaveBeenCalledWith({
      where: {
        tenantId: tenant.id,
        key: { in: [`history:${conversation.id}`, `message-conversation:${conversation.id}`] },
      },
    });
  });

  it('claims transferred conversations and persists seller replies with the current user', async () => {
    const user = {
      id: 'seller-1',
      name: 'Vendedor Um',
      email: 'seller@example.com',
      tenantId: tenant.id,
      role: Role.SELLER,
      idSeller: tenant.id,
    };
    prisma.chatConversation.findFirst
      .mockResolvedValueOnce({
        status: ChatConversationStatus.TRANSFERRED,
        assignedUserId: null,
      })
      .mockResolvedValueOnce(conversation)
      .mockResolvedValueOnce({
        status: ChatConversationStatus.TRANSFERRED,
        assignedUserId: user.id,
      })
      .mockResolvedValueOnce(conversation);

    await service.claimConversation(user, conversation.id);
    await service.replyAsSeller(user, conversation.id, 'Olá, posso ajudar.');

    expect(prisma.chatConversation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: ChatConversationStatus.TRANSFERRED,
          OR: [{ assignedUserId: null }, { assignedUserId: user.id }],
        }),
      })
    );
    expect(storedMessages).toContainEqual(
      expect.objectContaining({
        author: ChatMessageAuthor.SELLER,
        authorUserId: user.id,
        content: 'Olá, posso ajudar.',
      })
    );
  });

  it('persists client and agent messages and returns the provider reply', async () => {
    const result = await service.sendMessage(
      'loja-um',
      'https://loja-um.example',
      `Bearer ${'a'.repeat(43)}`,
      { clientMessageId: '11111111-1111-4111-8111-111111111111', content: 'Olá' }
    );

    expect(result).toMatchObject({
      conversationId: conversation.id,
      status: ChatConversationStatus.ACTIVE,
      reply: 'Posso ajudar com o estoque.',
    });
    expect(storedMessages.map(message => message.author)).toEqual([
      ChatMessageAuthor.CLIENT,
      ChatMessageAuthor.AGENT,
    ]);
    expect(storedMessages[1]).toMatchObject({
      provider: 'test-provider',
      providerResponseId: 'response-1',
      promptTokens: 20,
      completionTokens: 8,
    });
  });

  it('executes inventory searches only within the resolved tenant', async () => {
    const searchAvailableForChat = jest.fn().mockResolvedValue([
      {
        slug: 'honda-civic',
        brand: 'Honda',
        model: 'Civic',
        version: 'EXL',
        year: 2022,
        modelYear: 2023,
        mileage: 10_000,
        price: 15_000_000,
        photos: [{ type: 'PHOTO', url: 'https://media.example/civic.jpg' }],
      },
    ]);
    const complete = jest
      .fn()
      .mockResolvedValueOnce({
        responseId: 'response-1',
        message: {
          role: 'assistant',
          content: null,
          toolCalls: [
            {
              id: 'call-1',
              name: 'buscar_veiculos',
              arguments: JSON.stringify({ brand: 'Honda', maxPrice: 100000 }),
            },
          ],
        },
        promptTokens: 30,
        completionTokens: 10,
      })
      .mockResolvedValueOnce({
        responseId: 'response-2',
        message: { role: 'assistant', content: 'Não encontrei veículos com esses filtros.' },
        promptTokens: 40,
        completionTokens: 8,
      });
    const config = {
      get: jest.fn((key: string) => (key === 'NODE_ENV' ? 'production' : undefined)),
    } as unknown as ConfigService;
    service = new ChatService(
      prisma as unknown as PrismaService,
      config,
      makeProvider(complete),
      { searchAvailableForChat } as unknown as PublicVehiclesService,
      { upsertFromChat: jest.fn() } as unknown as LeadsService
    );

    const result = await service.sendMessage(
      'loja-um',
      'https://loja-um.example',
      `Bearer ${'b'.repeat(43)}`,
      { clientMessageId: '22222222-2222-4222-8222-222222222222', content: 'Tem Honda até cem mil?' }
    );

    expect(searchAvailableForChat).toHaveBeenCalledWith(tenant.id, {
      brand: 'Honda',
      maxPrice: 10_000_000,
    });
    expect(result.reply).toBe('Não encontrei veículos com esses filtros.');
    expect(result.vehicles).toEqual([
      {
        slug: 'honda-civic',
        brand: 'Honda',
        model: 'Civic',
        version: 'EXL',
        year: 2022,
        modelYear: 2023,
        mileage: 10_000,
        price: 15_000_000,
        photos: [{ type: 'PHOTO', url: 'https://media.example/civic.jpg' }],
        publicUrl: 'https://loja-um.example/veiculos/honda-civic',
      },
    ]);
    const firstCallMessages = complete.mock.calls[0][0].messages as ChatCompletionMessage[];
    expect(firstCallMessages[0].role).toBe('system');
  });

  it('does not create a lead from personal details the customer did not provide', async () => {
    const upsertFromChat = jest.fn().mockResolvedValue({ id: 'lead-1' });
    const complete = jest
      .fn()
      .mockResolvedValueOnce({
        responseId: 'response-1',
        message: {
          role: 'assistant',
          content: null,
          toolCalls: [
            {
              id: 'call-1',
              name: 'criar_ou_atualizar_lead',
              arguments: JSON.stringify({ name: 'Marina', phone: '11999999999' }),
            },
          ],
        },
        promptTokens: 25,
        completionTokens: 10,
      })
      .mockResolvedValueOnce({
        responseId: 'response-2',
        message: {
          role: 'assistant',
          content: 'Qual é seu nome e telefone para eu registrar o interesse?',
        },
        promptTokens: 30,
        completionTokens: 12,
      });
    const config = {
      get: jest.fn((key: string) => (key === 'NODE_ENV' ? 'production' : undefined)),
    } as unknown as ConfigService;
    service = new ChatService(
      prisma as unknown as PrismaService,
      config,
      makeProvider(complete),
      {
        searchAvailableForChat: jest.fn(),
        findAvailableBySlugForChat: jest.fn(),
      } as unknown as PublicVehiclesService,
      { upsertFromChat } as unknown as LeadsService
    );

    await service.sendMessage('loja-um', 'https://loja-um.example', `Bearer ${'c'.repeat(43)}`, {
      clientMessageId: '33333333-3333-4333-8333-333333333333',
      content: 'Tenho interesse em um carro.',
    });

    expect(upsertFromChat).not.toHaveBeenCalled();
    const secondCallMessages = complete.mock.calls[1][0].messages as ChatCompletionMessage[];
    expect(secondCallMessages[secondCallMessages.length - 1]).toMatchObject({
      role: 'tool',
      content: expect.stringContaining('"registered":false'),
    });
  });
});
