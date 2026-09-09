import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { BffAuthGuard } from './bff-auth.guard';
import { BffController } from './bff.controller';
import { BffService } from './bff.service';

@Module({
  imports: [
    HttpModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.development', '.env'],
    }),
  ],
  controllers: [BffController],
  providers: [BffService, BffAuthGuard],
})
export class BffModule {}
