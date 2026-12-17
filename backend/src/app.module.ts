import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './database/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { UsersModule } from './modules/users/users.module';
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { MediaModule } from './modules/media/media.module';
import { PublicVehiclesModule } from './modules/public-vehicles/public-vehicles.module';
import { AiModule } from './modules/ai/ai.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { QrCodeModule } from './modules/qrcode/qrcode.module';
import { MarketplacesModule } from './modules/marketplaces/marketplaces.module';
import { TenantSettingsModule } from './modules/tenant-settings/tenant-settings.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { LeadsModule } from './modules/leads/leads.module';
import { PublicContactsModule } from './modules/public-contacts/public-contacts.module';
import { ChatModule } from './modules/chat/chat.module';
import { PropertiesModule } from './modules/properties/properties.module';
import { PublicPropertiesModule } from './modules/public-properties/public-properties.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.development', '.env'],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    VehiclesModule,
    MediaModule,
    AiModule,
    CampaignsModule,
    QrCodeModule,
    MarketplacesModule,
    HealthModule,
    TenantSettingsModule,
    PublicVehiclesModule,
    DashboardModule,
    LeadsModule,
    PublicContactsModule,
    ChatModule,
    PropertiesModule,
    PublicPropertiesModule,
  ],
})
export class AppModule {}
