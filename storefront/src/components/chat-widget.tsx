'use client';

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { CarFront, LoaderCircle, MessageCircle, Send, X } from 'lucide-react';
import type { StorefrontLayout } from './storefront-ui';

type VehicleCard = {
  slug: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  modelYear: number;
  mileage: number;
  price: number;
  photos: Array<{ type: string; url: string }>;
  publicUrl: string | null;
};

type ChatMessage = {
  id: string;
  author: 'user' | 'assistant' | 'system';
  content: string;
  vehicles?: VehicleCard[];
};

type ChatStatus = 'ACTIVE' | 'TRANSFERRED' | 'CLOSED';

type ChatWidgetProps = {
  store: StorefrontLayout;
  basePath: string;
};

function parseError(result: unknown, fallback: string) {
  if (
    result &&
    typeof result === 'object' &&
    'message' in result &&
    typeof result.message === 'string'
  ) {
    return result.message;
  }
  return fallback;
}

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}

function toChatMessage(value: {
  id: string;
  author: string;
  content: string;
  vehicles?: VehicleCard[];
}): ChatMessage {
  return {
    id: value.id,
    author: value.author === 'CLIENT' ? 'user' : 'assistant',
    content: value.content,
    vehicles: value.vehicles,
  };
}

export function ChatWidget({ store, basePath }: ChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [status, setStatus] = useState<ChatStatus>('ACTIVE');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryMessage, setRetryMessage] = useState<{ id: string; content: string } | null>(null);
  const initializationLock = useRef(false);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const storageKey = `autocarro-chat:${store.slug}`;
  const fallbackColors: Record<string, string> = {
    autocarro: '#1264a3',
    modern: '#0d6efd',
    premium: '#6f42c1',
    sport: '#dc3545',
    onyx: '#d97707',
  };
  const configuredPrimary = store.branding.colors.primary;
  const primary = configuredPrimary && /^#[\da-f]{6}$/i.test(configuredPrimary)
    ? configuredPrimary
    : fallbackColors[store.branding.themeName ?? 'autocarro'] ?? fallbackColors.autocarro;
  const channels = [1, 3, 5].map(index => Number.parseInt(primary.slice(index, index + 2), 16) / 255);
  const luminance = channels
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((total, channel, index) => total + channel * [0.2126, 0.7152, 0.0722][index], 0);
  const widgetStyle = {
    '--store-primary': primary,
    '--store-primary-foreground': luminance > 0.179 ? '#17100a' : '#fff1e6',
  } as CSSProperties;

  const initialize = useCallback(async () => {
    if (initializationLock.current || initialized) return;
    initializationLock.current = true;
    setInitializing(true);
    setError(null);
    try {
      const savedToken = window.localStorage.getItem(storageKey);
      if (savedToken) {
        const historyResponse = await fetch(
          `/api/public/merchants/${encodeURIComponent(store.slug)}/chat/messages`,
          {
            headers: {
              Authorization: `Bearer ${savedToken}`,
              'X-Storefront-Origin': window.location.origin,
            },
            cache: 'no-store',
          }
        );
        if (historyResponse.ok) {
          const history = await historyResponse.json() as {
            status: ChatStatus;
            messages: Array<{ id: string; author: string; content: string; vehicles?: VehicleCard[] }>;
          };
          setSessionToken(savedToken);
          setStatus(history.status);
          setMessages(history.messages.map(toChatMessage));
          setInitialized(true);
          return;
        }
        if (historyResponse.status === 401 || historyResponse.status === 404) {
          window.localStorage.removeItem(storageKey);
          setSessionToken(null);
          setInitialized(false);
          setError('Não foi possível restaurar o histórico desta sessão.');
          return;
        } else {
          const result: unknown = await historyResponse.json().catch(() => null);
          throw new Error(parseError(result, 'Não foi possível carregar o histórico do chat.'));
        }
      }

      const response = await fetch(
        `/api/public/merchants/${encodeURIComponent(store.slug)}/chat/sessions`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok || !result || typeof result !== 'object' || !('sessionToken' in result) || typeof result.sessionToken !== 'string') {
        throw new Error(parseError(result, 'Não foi possível iniciar o atendimento. Tente novamente.'));
      }
      const session = result as {
        sessionToken: string;
        conversationId: string;
        status: ChatStatus;
        welcomeMessage: string;
      };
      window.localStorage.setItem(storageKey, session.sessionToken);
      setSessionToken(session.sessionToken);
      setStatus(session.status);
      setMessages([{
        id: `welcome-${session.conversationId}`,
        author: 'assistant',
        content: session.welcomeMessage,
      }]);
      setInitialized(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível iniciar o atendimento.');
    } finally {
      initializationLock.current = false;
      setInitializing(false);
    }
  }, [initialized, storageKey, store.slug]);

  useEffect(() => {
    if (open) transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight });
  }, [messages, open, sending]);

  const sendMessage = async (id: string, content: string, addToTranscript: boolean) => {
    if (!sessionToken || sending) return;
    setSending(true);
    setError(null);
    setRetryMessage(null);
    if (addToTranscript) setMessages(current => [...current, { id, author: 'user', content }]);
    try {
      const response = await fetch(
        `/api/public/merchants/${encodeURIComponent(store.slug)}/chat/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({ clientMessageId: id, content }),
        }
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok || !result || typeof result !== 'object') {
        throw new Error(parseError(result, 'Não foi possível enviar a mensagem. Tente novamente.'));
      }
      const reply = result as {
        status: ChatStatus;
        messageId: string;
        reply: string;
        vehicles?: VehicleCard[];
      };
      setStatus(reply.status);
      setMessages(current => [
        ...current,
        {
          id: reply.messageId,
          author: 'assistant',
          content: reply.reply,
          vehicles: reply.vehicles,
        },
      ]);
    } catch (cause) {
      setRetryMessage({ id, content });
      setError(cause instanceof Error ? cause.message : 'Não foi possível enviar a mensagem.');
    } finally {
      setSending(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setDraft('');
    void sendMessage(crypto.randomUUID(), content, true);
  };

  const retry = () => {
    if (retryMessage) void sendMessage(retryMessage.id, retryMessage.content, false);
  };

  return (
    <div className="store-chat-widget" style={widgetStyle}>
      {open && (
        <section className="store-chat-panel" aria-label={`Chat com ${store.displayName}`}>
          <header className="store-chat-header">
            <span className="store-chat-avatar"><MessageCircle size={19} aria-hidden="true" /></span>
            <span className="store-chat-heading">
              <strong>{store.displayName}</strong>
              <small>{status === 'TRANSFERRED' ? 'Atendimento encaminhado' : 'Assistente virtual'}</small>
            </span>
            <button type="button" className="store-chat-close" onClick={() => setOpen(false)} aria-label="Fechar chat">
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          <div className="store-chat-transcript" ref={transcriptRef} role="log" aria-live="polite">
            {initializing && (
              <div className="store-chat-loading"><LoaderCircle size={18} className="store-chat-spinner" /> Preparando atendimento...</div>
            )}
            {messages.map(message => (
              <article key={message.id} className={`store-chat-message store-chat-message--${message.author}`}>
                <p>{message.content}</p>
                {message.vehicles?.map(vehicle => {
                  const photo = vehicle.photos[0]?.url;
                  const href = vehicle.publicUrl || `${basePath}/veiculos/${encodeURIComponent(vehicle.slug)}`;
                  return (
                    <a className="store-chat-vehicle" href={href} key={vehicle.slug} target={vehicle.publicUrl ? '_blank' : undefined} rel={vehicle.publicUrl ? 'noreferrer' : undefined}>
                      {photo
                        ? <span className="store-chat-vehicle-photo" role="img" aria-label={`${vehicle.brand} ${vehicle.model}`} style={{ backgroundImage: `url("${photo}")` }} />
                        : <span className="store-chat-vehicle-photo store-chat-vehicle-photo--empty"><CarFront size={24} aria-hidden="true" /></span>}
                      <span className="store-chat-vehicle-copy">
                        <strong>{vehicle.brand} {vehicle.model}</strong>
                        <small>{vehicle.version ? `${vehicle.version} · ` : ''}{vehicle.year}/{vehicle.modelYear} · {vehicle.mileage.toLocaleString('pt-BR')} km</small>
                        <b>{formatPrice(vehicle.price)}</b>
                      </span>
                    </a>
                  );
                })}
              </article>
            ))}
            {sending && <div className="store-chat-loading"><LoaderCircle size={16} className="store-chat-spinner" /> Escrevendo...</div>}
          </div>

          {error && (
            <div className="store-chat-error" role="alert">
              <span>{error}</span>
              {retryMessage
                ? <button type="button" onClick={retry} disabled={sending}>Tentar novamente</button>
                : !initialized && <button type="button" onClick={() => { setError(null); void initialize(); }} disabled={initializing}>Tentar novamente</button>}
            </div>
          )}

          <form className="store-chat-form" onSubmit={submit}>
            <textarea
              value={draft}
              onChange={event => setDraft(event.target.value)}
              placeholder={status === 'TRANSFERRED' ? 'Aguarde um vendedor continuar...' : 'Escreva sua mensagem'}
              aria-label="Mensagem para o assistente"
              maxLength={2000}
              rows={1}
              disabled={!initialized || status !== 'ACTIVE' || sending}
            />
            <button type="submit" aria-label="Enviar mensagem" disabled={!draft.trim() || !initialized || status !== 'ACTIVE' || sending}>
              <Send size={17} aria-hidden="true" />
            </button>
          </form>
          <p className="store-chat-disclaimer">A conversa e os dados que você enviar serão usados pela loja para atender seu contato.</p>
          {sessionToken && (
            <button
              type="button"
              className="store-chat-delete"
              onClick={async () => {
                if (!window.confirm('Excluir permanentemente o histórico deste atendimento?')) return;
                try {
                  const response = await fetch(
                    `/api/public/merchants/${encodeURIComponent(store.slug)}/chat/sessions`,
                    { method: 'DELETE', headers: { Authorization: `Bearer ${sessionToken}` } }
                  );
                  if (!response.ok) throw new Error('Não foi possível excluir o histórico.');
                  window.localStorage.removeItem(storageKey);
                  setSessionToken(null);
                  setMessages([]);
                  setInitialized(false);
                  setStatus('ACTIVE');
                  setError(null);
                  setOpen(false);
                } catch (cause) {
                  setError(cause instanceof Error ? cause.message : 'Não foi possível excluir o histórico.');
                }
              }}
            >
              Excluir histórico
            </button>
          )}
        </section>
      )}
      <button
        type="button"
        className={`store-chat-toggle${open ? ' store-chat-toggle--open' : ''}`}
        onClick={() => {
          const nextOpen = !open;
          setOpen(nextOpen);
          if (nextOpen && !initialized) void initialize();
        }}
        aria-expanded={open}
        aria-label={open ? 'Fechar chat' : `Conversar com ${store.displayName}`}
      >
        {open ? <X size={22} aria-hidden="true" /> : <MessageCircle size={22} aria-hidden="true" />}
        <span>{open ? 'Fechar' : 'Chat'}</span>
      </button>
    </div>
  );
}
