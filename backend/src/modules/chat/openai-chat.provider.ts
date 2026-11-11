import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ChatAIProvider,
  ChatCompletionMessage,
  ChatCompletionResult,
  ChatToolDefinition,
} from './chat-ai-provider';

type OpenAiResponse = {
  id?: string;
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: Array<{
        id: string;
        function: { name: string; arguments: string };
      }>;
    };
  }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

const openAiRateLimitCodes = new Set([
  'insufficient_quota',
  'credit_balance_exhausted',
  'rate_limit_exceeded',
  'slow_down',
  'organization_spend_limit_exceeded',
  'project_spend_limit_exceeded',
  'organization_usage_limit_exceeded',
]);

@Injectable()
export class OpenAiChatProvider implements ChatAIProvider {
  readonly name = 'openai';
  private readonly apiKey: string;
  private readonly model: string;

  constructor(config: ConfigService) {
    this.apiKey = config.get<string>('OPENAI_API_KEY') || '';
    this.model =
      config.get<string>('CHAT_AI_MODEL') || config.get<string>('OPENAI_MODEL') || 'gpt-4o-mini';
  }

  async complete(input: {
    messages: ChatCompletionMessage[];
    tools: ChatToolDefinition[];
  }): Promise<ChatCompletionResult> {
    if (!this.apiKey) throw new Error('OPENAI_API_KEY is required for the chat provider');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(25_000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.2,
        max_tokens: 700,
        messages: input.messages.map(message => ({
          role: message.role,
          content: message.content,
          ...(message.name ? { name: message.name } : {}),
          ...(message.toolCallId ? { tool_call_id: message.toolCallId } : {}),
          ...(message.toolCalls
            ? {
                tool_calls: message.toolCalls.map(call => ({
                  id: call.id,
                  type: 'function',
                  function: { name: call.name, arguments: call.arguments },
                })),
              }
            : {}),
        })),
        tools: input.tools,
        tool_choice: 'auto',
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        const text = await response.text();
        let body: unknown;
        try {
          body = JSON.parse(text);
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
        }
        if (body && typeof body === 'object' && 'error' in body) {
          const error = body.error;
          if (
            error &&
            typeof error === 'object' &&
            'code' in error &&
            typeof error.code === 'string' &&
            openAiRateLimitCodes.has(error.code)
          ) {
            throw new Error(`OpenAI chat request failed with status 429 code=${error.code}`);
          }
        }
      }
      throw new Error(`OpenAI chat request failed with status ${response.status}`);
    }

    const body = (await response.json()) as OpenAiResponse;
    const output = body.choices?.[0]?.message;
    if (!output) throw new Error('OpenAI chat returned an empty response');

    return {
      responseId: body.id ?? null,
      message: {
        role: 'assistant',
        content: output.content ?? null,
        ...(output.tool_calls?.length
          ? {
              toolCalls: output.tool_calls.map(call => ({
                id: call.id,
                name: call.function.name,
                arguments: call.function.arguments,
              })),
            }
          : {}),
      },
      promptTokens: body.usage?.prompt_tokens ?? null,
      completionTokens: body.usage?.completion_tokens ?? null,
    };
  }
}
