import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { forwardChatRequest } from '../src/lib/chat-proxy.ts';

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('forwards the public storefront origin for history requests without Origin', async () => {
  let forwardedHeaders;
  globalThis.fetch = async (_url, options) => {
    forwardedHeaders = options.headers;
    return Response.json({ message: 'Chat session is invalid' }, { status: 401 });
  };

  const response = await forwardChatRequest(new Request('http://0.0.0.0:10000/api/chat/messages', {
    headers: {
      Authorization: 'Bearer test-token',
      'X-Storefront-Origin': 'https://storefront.example.com',
    },
  }), 'store', 'messages');

  assert.equal(forwardedHeaders.get('Origin'), 'https://storefront.example.com');
  assert.equal(forwardedHeaders.get('Authorization'), 'Bearer test-token');
  assert.equal(response.status, 401);
});

test('does not replace the browser Origin with the storefront hint', async () => {
  let forwardedHeaders;
  globalThis.fetch = async (_url, options) => {
    forwardedHeaders = options.headers;
    return Response.json({ message: 'Chat is not enabled for this origin' }, { status: 403 });
  };

  const response = await forwardChatRequest(new Request('http://0.0.0.0:10000/api/chat/messages', {
    headers: {
      Origin: 'https://other.example.com',
      'X-Storefront-Origin': 'https://storefront.example.com',
    },
  }), 'store', 'messages');

  assert.equal(forwardedHeaders.get('Origin'), 'https://other.example.com');
  assert.equal(response.status, 403);
});

test('does not use the storefront hint for requests that change data', async () => {
  let forwardedHeaders;
  globalThis.fetch = async (_url, options) => {
    forwardedHeaders = options.headers;
    return Response.json({ message: 'Chat is not enabled for this origin' }, { status: 403 });
  };

  const response = await forwardChatRequest(new Request('http://0.0.0.0:10000/api/chat/messages', {
    method: 'POST',
    headers: { 'X-Storefront-Origin': 'https://storefront.example.com' },
    body: '{}',
  }), 'store', 'messages');

  assert.equal(forwardedHeaders.get('Origin'), 'http://0.0.0.0:10000');
  assert.equal(response.status, 403);
});
