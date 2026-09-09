import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../users/roles.guard';
import { QrCodeController } from './qrcode.controller';
import { QrCodeService } from './qrcode.service';

@Module({
  imports: [ConfigModule, AuthModule],
  controllers: [QrCodeController],
  providers: [QrCodeService, RolesGuard],
})
export class QrCodeModule {}
