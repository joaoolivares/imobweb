import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { MediaModule } from '../media/media.module';
import { RolesGuard } from '../users/roles.guard';
import { AI_PROVIDER } from './ai-provider';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { MockAIProvider } from './mock-ai.provider';
import { OpenAiProvider } from './openai-ai.provider';

@Module({
  imports: [ConfigModule, AuthModule, MediaModule],
  controllers: [AiController],
  providers: [
    AiService,
    RolesGuard,
    MockAIProvider,
    OpenAiProvider,
    {
      provide: AI_PROVIDER,
      inject: [ConfigService, MockAIProvider, OpenAiProvider],
      useFactory: (config: ConfigService, mock: MockAIProvider, openai: OpenAiProvider) =>
        (config.get<string>('AI_PROVIDER') || 'mock').toLowerCase() === 'openai' ? openai : mock,
    },
  ],
})
export class AiModule {}
