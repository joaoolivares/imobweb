import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  Marketplace,
  MarketplaceConnectionStatus,
  MarketplacePublicationStatus,
} from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateMarketplaceConnectionDto } from './dto/create-marketplace-connection.dto';
import {
  MarketplaceConnectionResponseDto,
  MarketplacePublicationResponseDto,
} from './dto/marketplace.response.dto';
import { MarketplaceCredentialsCrypto } from './credentials.crypto';
import {
  MarketplaceProviderRegistry,
  MARKETPLACE_REGISTRY,
  MarketplaceVehicle,
} from './marketplace-provider';
import { MarketplaceSyncQueue, MARKETPLACE_SYNC_QUEUE } from './marketplace-sync.queue';

@Injectable()
export class MarketplacesService {
  constructor(
    private prisma: PrismaService,
    private crypto: MarketplaceCredentialsCrypto,
    @Inject(MARKETPLACE_REGISTRY) private registry: MarketplaceProviderRegistry,
    @Inject(MARKETPLACE_SYNC_QUEUE) private queue: MarketplaceSyncQueue
  ) {}

  async saveConnection(
    tenantId: string,
    dto: CreateMarketplaceConnectionDto
  ): Promise<MarketplaceConnectionResponseDto> {
    const credentials = this.crypto.encrypt(dto.credentials);
    const connection = await this.prisma.marketplaceConnection.upsert({
      where: { tenantId_marketplace: { tenantId, marketplace: dto.marketplace } },
      create: {
        tenantId,
        marketplace: dto.marketplace,
        status: dto.status ?? MarketplaceConnectionStatus.ACTIVE,
        credentials,
      },
      update: {
        status: dto.status ?? MarketplaceConnectionStatus.ACTIVE,
        credentials,
      },
    });
    return this.connectionResponse(connection);
  }

  async listConnections(tenantId: string): Promise<MarketplaceConnectionResponseDto[]> {
    const connections = await this.prisma.marketplaceConnection.findMany({
      where: { tenantId },
      orderBy: { marketplace: 'asc' },
    });
    return connections.map(connection => this.connectionResponse(connection));
  }

  async listPublications(tenantId: string): Promise<MarketplacePublicationResponseDto[]> {
    return this.prisma.marketplacePublication.findMany({
      where: { tenantId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async removeConnection(tenantId: string, marketplace: Marketplace): Promise<void> {
    await this.findConnection(tenantId, marketplace);
    await this.prisma.marketplaceConnection.delete({
      where: { tenantId_marketplace: { tenantId, marketplace } },
    });
  }

  async publish(
    tenantId: string,
    vehicleId: string,
    marketplace: Marketplace
  ): Promise<MarketplacePublicationResponseDto> {
    const vehicle = await this.findVehicle(tenantId, vehicleId);
    const connection = await this.findConnection(tenantId, marketplace);
    const provider = this.registry.get(marketplace);
    const publication = await this.upsertPublication(tenantId, vehicleId, marketplace, {
      status: MarketplacePublicationStatus.SYNCING,
      errorMessage: null,
    });

    try {
      const result = await this.queue.enqueue(() =>
        provider.publishVehicle(
          this.vehiclePayload(vehicle),
          this.crypto.decrypt(connection.credentials)
        )
      );
      return this.updatePublication(publication.id, tenantId, {
        externalId: result.externalId,
        status: MarketplacePublicationStatus.PUBLISHED,
        lastSyncAt: new Date(),
        errorMessage: null,
      });
    } catch (error) {
      return this.failPublication(publication.id, tenantId, error);
    }
  }

  async update(
    tenantId: string,
    vehicleId: string,
    marketplace: Marketplace
  ): Promise<MarketplacePublicationResponseDto> {
    const vehicle = await this.findVehicle(tenantId, vehicleId);
    const connection = await this.findConnection(tenantId, marketplace);
    const publication = await this.findPublication(tenantId, vehicleId, marketplace);
    if (!publication.externalId) throw new ConflictException('Vehicle has no external publication');
    const updated = await this.updatePublication(publication.id, tenantId, {
      status: MarketplacePublicationStatus.SYNCING,
      errorMessage: null,
    });

    try {
      await this.queue.enqueue(() =>
        this.registry
          .get(marketplace)
          .updateVehicle(
            publication.externalId!,
            this.vehiclePayload(vehicle),
            this.crypto.decrypt(connection.credentials)
          )
      );
      return this.updatePublication(updated.id, tenantId, {
        status: MarketplacePublicationStatus.PUBLISHED,
        lastSyncAt: new Date(),
        errorMessage: null,
      });
    } catch (error) {
      return this.failPublication(updated.id, tenantId, error);
    }
  }

  async remove(
    tenantId: string,
    vehicleId: string,
    marketplace: Marketplace
  ): Promise<MarketplacePublicationResponseDto> {
    const connection = await this.findConnection(tenantId, marketplace);
    const publication = await this.findPublication(tenantId, vehicleId, marketplace);
    if (!publication.externalId) throw new ConflictException('Vehicle has no external publication');
    try {
      await this.queue.enqueue(() =>
        this.registry
          .get(marketplace)
          .removeVehicle(publication.externalId!, this.crypto.decrypt(connection.credentials))
      );
      return this.updatePublication(publication.id, tenantId, {
        status: MarketplacePublicationStatus.REMOVED,
        lastSyncAt: new Date(),
        errorMessage: null,
      });
    } catch (error) {
      return this.failPublication(publication.id, tenantId, error);
    }
  }

  async status(
    tenantId: string,
    vehicleId: string,
    marketplace: Marketplace
  ): Promise<MarketplacePublicationResponseDto> {
    const connection = await this.findConnection(tenantId, marketplace);
    const publication = await this.findPublication(tenantId, vehicleId, marketplace);
    if (!publication.externalId) return publication;
    try {
      const result = await this.queue.enqueue(() =>
        this.registry
          .get(marketplace)
          .getPublicationStatus(
            publication.externalId!,
            this.crypto.decrypt(connection.credentials)
          )
      );
      return this.updatePublication(publication.id, tenantId, {
        status: result.status as MarketplacePublicationStatus,
        lastSyncAt: new Date(),
        errorMessage: result.errorMessage ?? null,
      });
    } catch (error) {
      return this.failPublication(publication.id, tenantId, error);
    }
  }

  private async findConnection(tenantId: string, marketplace: Marketplace) {
    const connection = await this.prisma.marketplaceConnection.findUnique({
      where: { tenantId_marketplace: { tenantId, marketplace } },
    });
    if (!connection || connection.status !== MarketplaceConnectionStatus.ACTIVE) {
      throw new ConflictException('Marketplace connection is not active');
    }
    return connection;
  }

  private async findVehicle(tenantId: string, vehicleId: string) {
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, tenantId } });
    if (!vehicle) throw new NotFoundException(`Vehicle with ID ${vehicleId} not found`);
    return vehicle;
  }

  private async findPublication(tenantId: string, vehicleId: string, marketplace: Marketplace) {
    const publication = await this.prisma.marketplacePublication.findUnique({
      where: { tenantId_vehicleId_marketplace: { tenantId, vehicleId, marketplace } },
    });
    if (!publication) throw new NotFoundException('Marketplace publication not found');
    return publication;
  }

  private async upsertPublication(
    tenantId: string,
    vehicleId: string,
    marketplace: Marketplace,
    data: Record<string, unknown>
  ) {
    return this.prisma.marketplacePublication.upsert({
      where: { tenantId_vehicleId_marketplace: { tenantId, vehicleId, marketplace } },
      create: {
        tenantId,
        vehicleId,
        marketplace,
        status: MarketplacePublicationStatus.PENDING,
        ...data,
      },
      update: data,
    });
  }

  private async updatePublication(id: string, tenantId: string, data: Record<string, unknown>) {
    return this.prisma.marketplacePublication.update({
      where: { id_tenantId: { id, tenantId } },
      data,
    });
  }

  private async failPublication(id: string, tenantId: string, error: unknown) {
    const message = error instanceof Error ? error.message : 'Marketplace operation failed';
    return this.updatePublication(id, tenantId, {
      status: MarketplacePublicationStatus.FAILED,
      lastSyncAt: new Date(),
      errorMessage: message.slice(0, 500),
    });
  }

  private connectionResponse(connection: {
    id: string;
    marketplace: Marketplace;
    status: MarketplaceConnectionStatus;
    createdAt: Date;
    updatedAt: Date;
  }): MarketplaceConnectionResponseDto {
    return connection;
  }

  private vehiclePayload(vehicle: Record<string, unknown>): MarketplaceVehicle {
    return vehicle as unknown as MarketplaceVehicle;
  }
}
