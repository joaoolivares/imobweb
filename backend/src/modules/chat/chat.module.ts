import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LeadsModule } from '../leads/leads.module';
import { PublicVehiclesModule } from '../public-vehicles/public-vehicles.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../users/roles.guard';
import { CHAT_AI_PROVIDER } from './chat-ai-provider';
import { ChatController } from './chat.controller';
import { ChatInboxController } from './chat-inbox.controller';
import { ChatService } from './chat.service';
import { MockChatProvider } from './mock-chat.provider';
import { OpenAiChatProvider } from './openai-chat.provider';

@Module({
  imports: [ConfigModule, AuthModule, LeadsModule, PublicVehiclesModule],
  controllers: [ChatController, ChatInboxController],
  providers: [
    ChatService,
    RolesGuard,
    MockChatProvider,
    OpenAiChatProvider,
    {
      provide: CHAT_AI_PROVIDER,
      inject: [ConfigService, MockChatProvider, OpenAiChatProvider],
      useFactory: (config: ConfigService, mock: MockChatProvider, openai: OpenAiChatProvider) => {
        const provider = (
          config.get<string>('CHAT_AI_PROVIDER') ||
          config.get<string>('AI_PROVIDER') ||
          'mock'
        ).toLowerCase();
        if (provider === 'mock') return mock;
        if (provider === 'openai') return openai;
        throw new Error(`Unsupported chat AI provider: ${provider}`);
      },
    },
  ],
})
export class ChatModule {}
