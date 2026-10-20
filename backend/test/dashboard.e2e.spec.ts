import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { InMemoryPrisma } from './helpers/in-memory-prisma';

describe('Dashboard metrics (e2e)', () => {
  let app: INestApplication;
  let ownerToken: string;
  let otherOwnerToken: string;
  let vehicleId: string;
  let leadId: string;

  async function login(email: string) {
    const response = await request(app.getHttpServer()).post('/auth/login').send({
      email,
      password: 'password123',
    });
    return response.body.access_token as string;
  }

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(new InMemoryPrisma())
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();

    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'dashboard-owner@example.com',
      password: 'password123',
      name: 'Dashboard Owner',
    });
    ownerToken = await login('dashboard-owner@example.com');

    const vehicleResponse = await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        brand: 'Honda',
        model: 'Civic',
        year: 2024,
        modelYear: 2025,
        mileage: 1000,
        color: 'Prata',
        fuelType: 'FLEX',
        transmission: 'AUTOMATIC',
        price: 12500000,
      })
      .expect(201);
    vehicleId = vehicleResponse.body.id;

    await request(app.getHttpServer())
      .post('/vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        brand: 'Toyota',
        model: 'Corolla',
        year: 2024,
        modelYear: 2025,
        mileage: 1000,
        color: 'Preto',
        fuelType: 'FLEX',
        transmission: 'AUTOMATIC',
        price: 15000000,
        status: 'PREPARING',
      })
      .expect(201);

    await request(app.getHttpServer()).post('/auth/register').send({
      email: 'dashboard-other@example.com',
      password: 'password123',
      name: 'Other Owner',
    });
    otherOwnerToken = await login('dashboard-other@example.com');
  });

  afterAll(async () => app.close());

  it('calculates real stock, lead, sales, and ticket metrics', async () => {
    const now = Date.now();
    await request(app.getHttpServer())
      .post('/campaigns')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Campanha ativa',
        startAt: new Date(now - 24 * 60 * 60 * 1000).toISOString(),
        endAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
        status: 'PUBLISHED',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post('/campaigns')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Rascunho futuro',
        startAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
        endAt: new Date(now + 48 * 60 * 60 * 1000).toISOString(),
        status: 'DRAFT',
      })
      .expect(201);

    const initial = await request(app.getHttpServer())
      .get('/dashboard/overview')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(initial.body.stock).toEqual({ total: 2, available: 1, preparing: 1, reserved: 0 });
    expect(initial.body.campaigns.activeCount).toBe(1);
    expect(initial.body.sales.count).toBe(0);
    expect(initial.body.sales.averageTicket).toBeNull();
    expect(initial.body.leads).toEqual({ activeCount: 0, requiresActionCount: 0 });

    const fallbackFeatures = await request(app.getHttpServer())
      .get('/dashboard/featured-vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(fallbackFeatures.body.source).toBe('RANDOM');
    expect(fallbackFeatures.body.vehicles).toHaveLength(2);
    expect(fallbackFeatures.body.vehicles.every((vehicle: { selection: string }) => vehicle.selection === 'RANDOM')).toBe(true);

    const prisma = app.get(PrismaService) as unknown as InMemoryPrisma;
    const secondVehicle = prisma.vehicles.find(vehicle => vehicle.id !== vehicleId)!;
    prisma.vehicles.find(vehicle => vehicle.id === vehicleId)!.viewCount = 12;
    const rankedFeatures = await request(app.getHttpServer())
      .get('/dashboard/featured-vehicles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(rankedFeatures.body.source).toBe('MIXED');
    expect(rankedFeatures.body.vehicles[0]).toMatchObject({ id: vehicleId, viewCount: 12, selection: 'VIEWS' });
    expect(rankedFeatures.body.vehicles[1]).toMatchObject({ id: secondVehicle.id, selection: 'RANDOM' });

    const leadResponse = await request(app.getHttpServer())
      .post('/dashboard/leads')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Ana Compradora', phone: '11999990000', vehicleId, message: 'Quer simular financiamento' })
      .expect(201);
    leadId = leadResponse.body.id;
    expect(leadResponse.body.vehicle).toMatchObject({ brand: 'Honda', model: 'Civic', price: 12500000 });

    const leadList = await request(app.getHttpServer())
      .get('/dashboard/leads')
      .query({ limit: 100, includeClosed: true })
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(leadList.body).toHaveLength(1);
    expect(leadList.body[0].id).toBe(leadId);

    const withLead = await request(app.getHttpServer())
      .get('/dashboard/overview')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(withLead.body.leads).toEqual({ activeCount: 1, requiresActionCount: 1 });

    await request(app.getHttpServer())
      .patch(`/dashboard/leads/${leadId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'CONTACTED', needsAction: false })
      .expect(200);

    const saleResponse = await request(app.getHttpServer())
      .post('/dashboard/sales')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ vehicleId, amount: 11800000 })
      .expect(201);
    expect(saleResponse.body.amount).toBe(11800000);

    const finalOverview = await request(app.getHttpServer())
      .get('/dashboard/overview')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(finalOverview.body.stock).toEqual({ total: 1, available: 0, preparing: 1, reserved: 0 });
    expect(finalOverview.body.sales.count).toBe(1);
    expect(finalOverview.body.sales.averageTicket).toBe(11800000);
    expect(finalOverview.body.leads).toEqual({ activeCount: 1, requiresActionCount: 0 });

    const salesHistory = await request(app.getHttpServer())
      .get('/dashboard/sales-history')
      .query({ range: 'weekly' })
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(salesHistory.body.currentSalesCount).toBe(1);
    expect(salesHistory.body.currentRevenue).toBe(11800000);
    expect(salesHistory.body.current.reduce((sum: number, bucket: { revenue: number }) => sum + bucket.revenue, 0)).toBe(11800000);
  });

  it('does not expose or mutate records across tenants', async () => {
    const otherLead = await request(app.getHttpServer())
      .post('/dashboard/leads')
      .set('Authorization', `Bearer ${otherOwnerToken}`)
      .send({ name: 'Outro lead' })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/dashboard/leads/${otherLead.body.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ needsAction: false })
      .expect(404);

    const isolatedSummary = await request(app.getHttpServer())
      .get('/dashboard/overview')
      .set('Authorization', `Bearer ${otherOwnerToken}`)
      .expect(200);
    expect(isolatedSummary.body.stock.total).toBe(0);
    expect(isolatedSummary.body.leads.activeCount).toBe(1);
  });
});