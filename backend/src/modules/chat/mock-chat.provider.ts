import { Injectable } from '@nestjs/common';
import {
  ChatAIProvider,
  ChatCompletionMessage,
  ChatCompletionResult,
  ChatToolDefinition,
} from './chat-ai-provider';

@Injectable()
export class MockChatProvider implements ChatAIProvider {
  readonly name = 'mock';

  async complete(input: {
    messages: ChatCompletionMessage[];
    tools: ChatToolDefinition[];
  }): Promise<ChatCompletionResult> {
    const lastUserMessage = [...input.messages].reverse().find(message => message.role === 'user');
    const isToolResponse = input.messages.some(message => message.role === 'tool');
    return {
      responseId: null,
      message: {
        role: 'assistant',
        content: isToolResponse
          ? 'Encontrei informações no sistema. Se quiser, posso ajudar com mais detalhes ou chamar um vendedor.'
          : `Olá! Sou o assistente virtual da loja. Recebi sua mensagem: "${lastUserMessage?.content ?? ''}". Como posso ajudar?`,
      },
      promptTokens: null,
      completionTokens: null,
    };
  }
}
