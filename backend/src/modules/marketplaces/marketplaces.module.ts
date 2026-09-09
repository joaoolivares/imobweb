import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../users/roles.guard';
import { MarketplaceCredentialsCrypto } from './credentials.crypto';
import { MARKETPLACE_REGISTRY } from './marketplace-provider';
import { MarketplacesController } from './marketplaces.controller';
import { MarketplaceRegistryService } from './marketplace-registry.service';
import { MarketplacesService } from './marketplaces.service';
import { MockMarketplaceProvider } from './mock-marketplace.provider';
import { SocarraoProvider } from './socarrao.provider';
import { WebmotorsProvider } from './webmotors.provider';
import { InlineMarketplaceSyncQueue, MARKETPLACE_SYNC_QUEUE } from './marketplace-sync.queue';

@Module({
  imports: [ConfigModule, AuthModule],
  controllers: [MarketplacesController],
  providers: [
    MarketplacesService,
    MarketplaceCredentialsCrypto,
    { provide: MARKETPLACE_SYNC_QUEUE, useClass: InlineMarketplaceSyncQueue },
    RolesGuard,
    MockMarketplaceProvider,
    WebmotorsProvider,
    SocarraoProvider,
    {
      provide: MARKETPLACE_REGISTRY,
      inject: [WebmotorsProvider, SocarraoProvider, MockMarketplaceProvider],
      useFactory: (webmotors: WebmotorsProvider, socarrao: SocarraoProvider) =>
        new MarketplaceRegistryService([webmotors, socarrao]),
    },
  ],
})
export class MarketplacesModule {}
