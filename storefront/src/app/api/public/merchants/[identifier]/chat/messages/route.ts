import { forwardChatRequest } from '@/lib/chat-proxy';

type RouteContext = { params: Promise<{ identifier: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const { identifier } = await params;
  return forwardChatRequest(request, identifier, 'messages');
}

export async function GET(request: Request, { params }: RouteContext) {
  const { identifier } = await params;
  return forwardChatRequest(request, identifier, 'messages');
}
