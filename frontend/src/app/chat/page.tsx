"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  LoaderCircle,
  MessageCircle,
  RotateCw,
  Send,
  UserRound,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAuth } from "@/lib/authContext";

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

type ConversationStatus = "ACTIVE" | "TRANSFERRED" | "FINISHED";
type ChatMessage = {
  id: string;
  author: "CLIENT" | "AGENT" | "SELLER" | "SYSTEM";
  authorUserId: string | null;
  content: string;
  createdAt: string;
};
type LeadSummary = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
} | null;
type Conversation = {
  id: string;
  status: ConversationStatus;
  summary: string | null;
  assignedUserId: string | null;
  transferredAt: string | null;
  finishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  lead: LeadSummary;
  messages: ChatMessage[];
};

function messagePreview(conversation: Conversation) {
  return (
    conversation.messages[0]?.content || conversation.summary || "Sem mensagens"
  );
}

function formattedDate(value: string) {
  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function statusLabel(status: ConversationStatus) {
  if (status === "TRANSFERRED") return "Aguardando vendedor";
  if (status === "FINISHED") return "Finalizada";
  return "Assistente ativo";
}

export default function ChatInboxPage() {
  const { user, fetch: authFetch } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const detailRequestRef = useRef(0);

  const loadConversation = useCallback(
    async (id: string) => {
      const requestId = ++detailRequestRef.current;
      setDetailLoading(true);
      setError(null);
      try {
        const response = await authFetch(`${API_URL}/chat/conversations/${id}`);
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok)
          throw new Error("Não foi possível abrir esta conversa.");
        if (detailRequestRef.current === requestId)
          setSelected(data as Conversation);
      } catch (cause) {
        if (detailRequestRef.current === requestId) {
          setError(
            cause instanceof Error ? cause.message : "Erro ao abrir conversa.",
          );
        }
      } finally {
        if (detailRequestRef.current === requestId) setDetailLoading(false);
      }
    },
    [authFetch],
  );

  const refresh = useCallback(async () => {
    const response = await authFetch(`${API_URL}/chat/conversations`);
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        data &&
        typeof data === "object" &&
        "message" in data &&
        typeof data.message === "string"
          ? data.message
          : "Não foi possível carregar as conversas.";
      throw new Error(message);
    }
    const rows = data as Conversation[];
    setConversations(rows);
  }, [authFetch]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = async () => {
      try {
        const response = await authFetch(`${API_URL}/chat/conversations`);
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            data &&
            typeof data === "object" &&
            "message" in data &&
            typeof data.message === "string"
              ? data.message
              : "Não foi possível carregar as conversas.";
          throw new Error(message);
        }
        if (active) setConversations(data as Conversation[]);
      } catch (cause) {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "Erro ao carregar conversas.",
          );
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [authFetch, user]);

  const selectConversation = (id: string) => {
    setSelectedId(id);
    void loadConversation(id);
  };

  const mutateConversation = async (action: "claim" | "finish") => {
    if (!selected) return;
    setError(null);
    try {
      const response = await authFetch(
        `${API_URL}/chat/conversations/${selected.id}/${action}`,
        {
          method: action === "claim" ? "POST" : "PATCH",
        },
      );
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          data &&
          typeof data === "object" &&
          "message" in data &&
          typeof data.message === "string"
            ? data.message
            : "Não foi possível atualizar a conversa.";
        throw new Error(message);
      }
      setSelected(data as Conversation);
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível atualizar a conversa.",
      );
    }
  };

  const sendReply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !draft.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const response = await authFetch(
        `${API_URL}/chat/conversations/${selected.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: draft.trim() }),
        },
      );
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          data &&
          typeof data === "object" &&
          "message" in data &&
          typeof data.message === "string"
            ? data.message
            : "Não foi possível enviar a resposta.";
        throw new Error(message);
      }
      setDraft("");
      setSelected(data as Conversation);
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Erro ao enviar a resposta.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 pb-8">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#b70011]">
              Atendimento
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#191c1e]">
              Conversas do chat
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              Acompanhe os atendimentos encaminhados pelo assistente e continue
              a conversa com o cliente.
            </p>
          </div>
          <button
            type="button"
            disabled={refreshing}
            onClick={async () => {
              setRefreshing(true);
              try {
                await refresh();
              } catch (cause) {
                setError(
                  cause instanceof Error
                    ? cause.message
                    : "Não foi possível atualizar as conversas.",
                );
              } finally {
                setRefreshing(false);
              }
            }}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e0e3e5] bg-white px-3 text-xs font-semibold text-[#343a46] disabled:opacity-60"
          >
            <RotateCw size={14} className={refreshing ? "animate-spin" : ""} />{" "}
            Atualizar
          </button>
        </header>
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle size={16} />
            {error}
          </div>
        )}
        <section className="grid min-h-[620px] overflow-hidden rounded-xl border border-[#e0e3e5] bg-white shadow-sm lg:grid-cols-[340px_1fr]">
          <aside className="border-b border-[#e0e3e5] lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between border-b border-[#e8ebef] px-4 py-4">
              <h2 className="text-sm font-bold text-[#343a46]">Atendimentos</h2>
              <span className="rounded-full bg-[#f0f2f5] px-2.5 py-1 text-[10px] font-bold text-[#667085]">
                {conversations.length}
              </span>
            </div>
            {loading ? (
              <div className="flex justify-center p-8">
                <LoaderCircle className="animate-spin text-[#667085]" />
              </div>
            ) : (
              <div className="max-h-[720px] overflow-y-auto">
                {conversations.map((conversation) => (
                  <button
                    type="button"
                    key={conversation.id}
                    onClick={() => selectConversation(conversation.id)}
                    className={`block w-full border-b border-[#f0f2f5] p-4 text-left transition hover:bg-[#f7f9fb] ${selectedId === conversation.id ? "bg-[#fff4f3]" : ""}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <strong className="truncate text-xs text-[#202632]">
                        {conversation.lead?.name || "Visitante"}
                      </strong>
                      <span
                        className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${conversation.status === "TRANSFERRED" ? "bg-amber-100 text-amber-800" : conversation.status === "FINISHED" ? "bg-slate-100 text-slate-600" : "bg-blue-50 text-blue-700"}`}
                      >
                        {statusLabel(conversation.status)}
                      </span>
                    </span>
                    <span className="mt-2 block truncate text-[11px] text-[#667085]">
                      {messagePreview(conversation)}
                    </span>
                    <span className="mt-2 block text-[9px] text-[#8992a0]">
                      {formattedDate(conversation.updatedAt)}
                    </span>
                  </button>
                ))}
                {!conversations.length && (
                  <p className="p-6 text-center text-xs text-[#7a8492]">
                    Ainda não há conversas registradas.
                  </p>
                )}
              </div>
            )}
          </aside>

          <div className="flex min-h-[620px] flex-col">
            {!selectedId ? (
              <div className="grid flex-1 place-items-center p-8 text-center text-sm text-[#7a8492]">
                <span>
                  <MessageCircle className="mx-auto mb-3 size-8" />
                  Selecione uma conversa para ver o histórico.
                </span>
              </div>
            ) : detailLoading || !selected ? (
              <div className="grid flex-1 place-items-center">
                <LoaderCircle className="animate-spin text-[#667085]" />
              </div>
            ) : (
              <>
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8ebef] px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f0f2f5] text-[#667085]">
                      <UserRound size={18} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-[#202632]">
                        {selected.lead?.name || "Visitante"}
                      </h2>
                      <p className="truncate text-[10px] text-[#667085]">
                        {selected.lead?.phone ||
                          selected.lead?.email ||
                          statusLabel(selected.status)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {selected.status === "TRANSFERRED" &&
                      !selected.assignedUserId && (
                        <button
                          type="button"
                          onClick={() => void mutateConversation("claim")}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#b70011] px-3 text-[11px] font-bold text-white"
                        >
                          <Check size={14} /> Assumir
                        </button>
                      )}
                    {selected.status === "TRANSFERRED" &&
                      selected.assignedUserId === user?.id && (
                        <button
                          type="button"
                          onClick={() => void mutateConversation("finish")}
                          className="h-9 rounded-lg border border-[#e0e3e5] px-3 text-[11px] font-bold text-[#343a46]"
                        >
                          Finalizar
                        </button>
                      )}
                  </div>
                </header>
                <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-[#f7f9fb] p-5">
                  {selected.messages.map((message) => (
                    <article
                      key={message.id}
                      className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${message.author === "CLIENT" ? "self-start rounded-bl-sm bg-white text-[#343a46]" : message.author === "SELLER" ? "self-end rounded-br-sm bg-[#e8f0f7] text-[#24394d]" : message.author === "SYSTEM" ? "self-center bg-[#e9edf2] text-[#687386]" : "self-end rounded-br-sm bg-[#b70011] text-white"}`}
                    >
                      <p className="whitespace-pre-wrap">{message.content}</p>
                      <time className="mt-1.5 block text-right text-[9px] opacity-60">
                        {formattedDate(message.createdAt)}
                        {message.author === "SELLER" &&
                        message.authorUserId === user?.id
                          ? " · Você"
                          : ""}
                      </time>
                    </article>
                  ))}
                </div>
                {selected.status === "TRANSFERRED" &&
                  selected.assignedUserId === user?.id && (
                    <form
                      onSubmit={sendReply}
                      className="flex items-end gap-2 border-t border-[#e8ebef] p-4"
                    >
                      <textarea
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        maxLength={3000}
                        rows={2}
                        placeholder="Escreva para o cliente..."
                        className="min-h-11 flex-1 resize-y rounded-lg border border-[#dfe3e8] px-3 py-2 text-xs outline-none focus:border-[#b70011]"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim() || sending}
                        className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#b70011] text-white disabled:opacity-50"
                        aria-label="Enviar resposta"
                      >
                        {sending ? (
                          <LoaderCircle className="animate-spin" size={17} />
                        ) : (
                          <Send size={17} />
                        )}
                      </button>
                    </form>
                  )}
                {selected.status === "TRANSFERRED" &&
                  selected.assignedUserId &&
                  selected.assignedUserId !== user?.id && (
                    <p className="border-t border-[#e8ebef] p-4 text-center text-xs text-[#667085]">
                      Esta conversa está atribuída a outro vendedor.
                    </p>
                  )}
                {selected.status === "FINISHED" && (
                  <p className="border-t border-[#e8ebef] p-4 text-center text-xs text-[#667085]">
                    Atendimento finalizado.
                  </p>
                )}
                {selected.status === "ACTIVE" && (
                  <p className="border-t border-[#e8ebef] p-4 text-center text-xs text-[#667085]">
                    O assistente ainda está atendendo. Quando transferido, um
                    vendedor poderá assumir a conversa.
                  </p>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
