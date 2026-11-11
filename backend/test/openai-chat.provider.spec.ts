import { ConfigService } from '@nestjs/config';
import { OpenAiChatProvider } from '../src/modules/chat/openai-chat.provider';

describe('OpenAiChatProvider', () => {
  const provider = new OpenAiChatProvider({
    get: (key: string) => (key === 'OPENAI_API_KEY' ? 'test-key' : undefined),
  } as ConfigService);
  const input = { messages: [], tools: [] };

  afterEach(() => jest.restoreAllMocks());

  it.each(['credit_balance_exhausted', 'rate_limit_exceeded', 'insufficient_quota'])(
    'reports the known 429 code %s without the upstream message',
    async code => {
      jest.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ error: { code, message: 'private upstream detail' } }), {
          status: 429,
        })
      );

      await expect(provider.complete(input)).rejects.toThrow(
        `OpenAI chat request failed with status 429 code=${code}`
      );
    }
  );

  it.each([JSON.stringify({ error: { code: 'untrusted detail' } }), 'not json'])(
    'does not log unknown or malformed response bodies',
    async body => {
      jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body, { status: 429 }));

      await expect(provider.complete(input)).rejects.toThrow(
        /^OpenAI chat request failed with status 429$/
      );
    }
  );
});
