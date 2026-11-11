export const CHAT_AI_PROVIDER = Symbol('CHAT_AI_PROVIDER');

export type ChatCompletionRole = 'system' | 'user' | 'assistant' | 'tool';

export interface ChatCompletionToolCall {
  id: string;
  name: string;
  arguments: string;
}

export interface ChatCompletionMessage {
  role: ChatCompletionRole;
  content: string | null;
  name?: string;
  toolCallId?: string;
  toolCalls?: ChatCompletionToolCall[];
}

export interface ChatToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface ChatCompletionResult {
  responseId: string | null;
  message: ChatCompletionMessage;
  promptTokens: number | null;
  completionTokens: number | null;
}

export interface ChatAIProvider {
  readonly name: string;
  complete(input: {
    messages: ChatCompletionMessage[];
    tools: ChatToolDefinition[];
  }): Promise<ChatCompletionResult>;
}
