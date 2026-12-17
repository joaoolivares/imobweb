import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { LeadsService } from '../src/modules/leads/leads.service';
import { InMemoryPrisma } from './helpers/in-memory-prisma';

describe('Leads pipeline (e2e)', () => {
  let app: INestApplication;
  let ownerToken: string;
  let sellerToken: string;
  let otherToken: string;
  let ownerPropertyId: string;
  let otherPropertyId: string;
  let prisma: InMemoryPrisma;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function login(email: string) {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'password123' });
    return response.body.access_token as string;
  }

  async function createLead(name: string, token = ownerToken) {
    const response = await request(app.getHttpServer())
      .post('/leads')
      .set(auth(token))
      .send({ name })
      .expect(201);
    return response.body.id as string;
  }

  const move = (id: string, body: Record<string, unknown>, token = ownerToken) =>
    request(app.getHttpServer()).patch(`/leads/${id}/move`).set(auth(token)).send(body);

  const board = async (token = ownerToken, query: Record<string, string> = {}) => {
    const response = await request(app.getHttpServer())
      .get('/leads/board')
      .query(query)
      .set(auth(token))
      .expect(200);
    return response.body.columns as Array<{
      status: string;
      count: number;
      totalAmount: number;
      leads: Array<{ id: string; name: string; needsAction: boolean }>;
    }>;
  };

  beforeAll(async () => {
    prisma = new InMemoryPrisma();
    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })
    );
    await app.init();

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'leads-owner@example.com', password: 'password123', name: 'Leads Owner' });
    ownerToken = await login('leads-owner@example.com');
    const ownerTenantId = prisma.users.find(
      user => user.email === 'leads-owner@example.com'
    )!.tenantId;
    ownerPropertyId = '00000000-0000-4000-8000-000000000001';
    prisma.properties.push({
      id: ownerPropertyId,
      tenantId: ownerTenantId,
      title: 'Apartamento Centro',
      propertyType: 'APARTMENT',
      transactionType: 'SALE',
      status: 'AVAILABLE',
      price: 25000000,
      neighborhood: 'Centro',
      city: 'Porto Alegre',
      state: 'RS',
    });

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'leads-other@example.com', password: 'password123', name: 'Other Owner' });
    otherToken = await login('leads-other@example.com');
    const otherTenantId = prisma.users.find(
      user => user.email === 'leads-other@example.com'
    )!.tenantId;
    otherPropertyId = '00000000-0000-4000-8000-000000000002';
    prisma.properties.push({
      id: otherPropertyId,
      tenantId: otherTenantId,
      title: 'Casa Privada',
      propertyType: 'HOUSE',
      transactionType: 'SALE',
      status: 'AVAILABLE',
      price: 50000000,
      neighborhood: null,
      city: 'Porto Alegre',
      state: 'RS',
    });

    await request(app.getHttpServer())
      .post('/users')
      .set(auth(ownerToken))
      .send({
        email: 'leads-seller@example.com',
        password: 'password123',
        name: 'Seller',
        role: 'SELLER',
      })
      .expect(201);
    sellerToken = await login('leads-seller@example.com');
  });

  afterAll(async () => app.close());

  it('returns the seven pipeline columns in order', async () => {
    const columns = await board();
    expect(columns.map(column => column.status)).toEqual([
      'NEW',
      'FIRST_CONTACT',
      'NEGOTIATING',
      'VISIT_SCHEDULED',
      'PROPOSAL_SENT',
      'WON',
      'LOST',
    ]);
  });

  it('puts new leads on top of the NEW column', async () => {
    const first = await createLead('Primeiro');
    const second = await createLead('Segundo');
    const newColumn = (await board()).find(column => column.status === 'NEW')!;
    const ids = newColumn.leads.map(lead => lead.id);
    expect(ids.indexOf(second)).toBeLessThan(ids.indexOf(first));
  });

  it('moves leads between columns, records history and reorders', async () => {
    const a = await createLead('Move A');
    const b = await createLead('Move B');

    await move(a, { status: 'FIRST_CONTACT', position: 0 }).expect(200);
    await move(b, { status: 'FIRST_CONTACT', position: 0 }).expect(200);
    let column = (await board()).find(item => item.status === 'FIRST_CONTACT')!;
    expect(column.leads.map(lead => lead.id)).toEqual([b, a]);
    expect(column.leads.every(lead => !lead.needsAction)).toBe(true);

    await move(b, { status: 'FIRST_CONTACT', position: 1 }).expect(200);
    column = (await board()).find(item => item.status === 'FIRST_CONTACT')!;
    expect(column.leads.map(lead => lead.id)).toEqual([a, b]);

    const detail = await request(app.getHttpServer())
      .get(`/leads/${a}`)
      .set(auth(ownerToken))
      .expect(200);
    expect(detail.body.activities).toHaveLength(1);
    expect(detail.body.activities[0]).toMatchObject({
      type: 'STATUS_CHANGE',
      fromStatus: 'NEW',
      toStatus: 'FIRST_CONTACT',
    });
  });

  it('requires visitAt to schedule a visit and flags overdue visits', async () => {
    const id = await createLead('Visita');
    await move(id, { status: 'VISIT_SCHEDULED' }).expect(400);

    await move(id, {
      status: 'VISIT_SCHEDULED',
      visitAt: new Date(Date.now() + 86400000).toISOString(),
    }).expect(200);
    let column = (await board()).find(item => item.status === 'VISIT_SCHEDULED')!;
    expect(column.leads.find(lead => lead.id === id)!.needsAction).toBe(false);

    prisma.leads.find(lead => lead.id === id)!.visitAt = new Date(Date.now() - 3600000);
    column = (await board()).find(item => item.status === 'VISIT_SCHEDULED')!;
    expect(column.leads.find(lead => lead.id === id)!.needsAction).toBe(true);
  });

  it('requires lostReason to mark a lead as lost and stores it', async () => {
    const id = await createLead('Perdido');
    await move(id, { status: 'LOST' }).expect(400);
    const response = await move(id, { status: 'LOST', lostReason: 'Comprou em outra loja' }).expect(
      200
    );
    expect(response.body).toMatchObject({
      status: 'LOST',
      lostReason: 'Comprou em outra loja',
      needsAction: false,
    });
  });

  it('sums proposal amounts per column', async () => {
    const id = await createLead('Proposta');
    await move(id, { status: 'PROPOSAL_SENT', proposalAmount: 9000000 }).expect(200);
    const column = (await board()).find(item => item.status === 'PROPOSAL_SENT')!;
    expect(column.totalAmount).toBe(9000000);
    expect(column.count).toBe(1);
  });

  it('only lets owners and admins reopen closed leads', async () => {
    const id = await createLead('Fechado');
    await move(id, { status: 'WON' }, sellerToken).expect(200);
    await move(id, { status: 'NEGOTIATING' }, sellerToken).expect(403);
    await move(id, { status: 'NEGOTIATING' }).expect(200);
  });

  it('adds notes to the timeline', async () => {
    const id = await createLead('Notas');
    await request(app.getHttpServer())
      .post(`/leads/${id}/notes`)
      .set(auth(ownerToken))
      .send({ content: 'Cliente pediu retorno amanhã' })
      .expect(201);
    const detail = await request(app.getHttpServer())
      .get(`/leads/${id}`)
      .set(auth(ownerToken))
      .expect(200);
    expect(detail.body.activities[0]).toMatchObject({
      type: 'NOTE',
      content: 'Cliente pediu retorno amanhã',
    });
  });

  it('filters the board by search text', async () => {
    await createLead('Maria Busca');
    const columns = await board(ownerToken, { search: 'maria busca' });
    const names = columns.flatMap(column => column.leads.map(lead => lead.name));
    expect(names).toEqual(['Maria Busca']);
  });

  it('associates leads with properties and filters the board by property', async () => {
    const response = await request(app.getHttpServer())
      .post('/leads')
      .set(auth(ownerToken))
      .send({ name: 'Interessado no Centro', propertyId: ownerPropertyId })
      .expect(201);
    expect(response.body).toMatchObject({
      propertyId: ownerPropertyId,
      property: { title: 'Apartamento Centro', city: 'Porto Alegre' },
    });

    const columns = await board(ownerToken, { propertyId: ownerPropertyId });
    expect(columns.flatMap(column => column.leads.map(lead => lead.name))).toEqual([
      'Interessado no Centro',
    ]);
  });

  it('rejects linking a lead to another tenant property', async () => {
    await request(app.getHttpServer())
      .post('/leads')
      .set(auth(ownerToken))
      .send({ name: 'Vínculo indevido', propertyId: otherPropertyId })
      .expect(404);
  });

  it('isolates leads by tenant', async () => {
    const id = await createLead('Privado');
    await move(id, { status: 'NEGOTIATING' }, otherToken).expect(404);
    await request(app.getHttpServer()).get(`/leads/${id}`).set(auth(otherToken)).expect(404);
    await request(app.getHttpServer())
      .post(`/leads/${id}/notes`)
      .set(auth(otherToken))
      .send({ content: 'x' })
      .expect(404);
    const otherNames = (await board(otherToken)).flatMap(column =>
      column.leads.map(lead => lead.name)
    );
    expect(otherNames).not.toContain('Privado');
  });

  it('computes positions between neighbours', () => {
    expect(LeadsService.computePosition([], 3)).toBe(0);
    expect(LeadsService.computePosition([1, 2], 0)).toBe(0);
    expect(LeadsService.computePosition([1, 2], 1)).toBe(1.5);
    expect(LeadsService.computePosition([1, 2], 9)).toBe(3);
  });
});
