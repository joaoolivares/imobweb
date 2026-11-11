const API_BASE_URL = (process.env.STOREFRONT_API_URL || 'http://localhost:3001').replace(/\/$/, '');

export async function forwardChatRequest(
  request: Request,
  identifier: string,
  resource: 'sessions' | 'messages'
) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  const origin = request.headers.get('origin')
    || (request.method === 'GET' ? request.headers.get('x-storefront-origin') : null)
    || new URL(request.url).origin;
  const authorization = request.headers.get('authorization');
  if (origin) headers.set('Origin', origin);
  if (authorization) headers.set('Authorization', authorization);

  const method = request.method === 'GET'
    ? 'GET'
    : request.method === 'DELETE'
      ? 'DELETE'
      : 'POST';
  let body: string | undefined;
  if (method === 'POST') {
    try {
      body = await request.text();
    } catch {
      return Response.json({ message: 'Não foi possível ler a solicitação.' }, { status: 400 });
    }
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/public/merchants/${encodeURIComponent(identifier)}/chat/${resource}`,
      {
        method,
        headers,
        ...(body !== undefined ? { body } : {}),
        cache: 'no-store',
        signal: request.signal,
      }
    );
    return new Response(await response.text(), {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return Response.json(
      { message: 'O atendimento está temporariamente indisponível. Tente novamente.' },
      { status: 502 }
    );
  }
}
