type RouteContext = { params: Promise<{ identifier: string }> };

const API_BASE_URL = (process.env.STOREFRONT_API_URL || 'http://localhost:3001').replace(/\/$/, '');

export async function POST(request: Request, { params }: RouteContext) {
  const { identifier } = await params;
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return Response.json({ message: 'Dados do formulário inválidos.' }, { status: 400 });
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/public/merchants/${encodeURIComponent(identifier)}/contacts`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        cache: 'no-store',
      },
    );
    const data = await response.json().catch(() => ({ message: 'Não foi possível enviar o contato.' }));
    return Response.json(data, { status: response.status });
  } catch {
    return Response.json({ message: 'Serviço de contato indisponível. Tente novamente.' }, { status: 502 });
  }
}