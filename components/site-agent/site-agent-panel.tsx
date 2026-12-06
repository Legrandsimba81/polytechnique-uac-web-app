"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Search,
  MessageCircle,
  ExternalLink,
  Send,
  RefreshCw,
  WifiOff,
  History,
  Plus,
  MessageSquare,
} from "lucide-react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SITE_FAQ,
  CONTEXT_SUGGESTIONS,
  type FaqItem,
} from "@/lib/site-agent/faq";
import { searchFaq } from "@/lib/site-agent/search";
import { MarkdownContent } from "./markdown-content";
import { cn } from "@/lib/utils";

type Tab = "faq" | "chat";

type HistoryItem = {
  id: string;
  title: string | null;
  lastMessageAt: string;
  messageCount: number;
  status: string;
};

export function SiteAgentPanel({
  open,
  onClose,
  aiEnabled,
  currentPath,
}: {
  open: boolean;
  onClose: () => void;
  aiEnabled: boolean;
  currentPath: string;
}) {
  const [tab, setTab] = useState<Tab>(aiEnabled ? "chat" : "faq");
  const [query, setQuery] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [initialMessages, setInitialMessages] = useState<UIMessage[]>([]);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(false);

  // Historique
  const [showHistory, setShowHistory] = useState(false);
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const refreshHistory = useCallback(() => {
    if (!aiEnabled) return;
    setHistoryLoading(true);
    fetch("/api/site-agent/history")
      .then((r) => (r.ok ? r.json() : { conversations: [] }))
      .then((data) => setHistoryList(data.conversations ?? []))
      .catch(() => setHistoryList([]))
      .finally(() => setHistoryLoading(false));
  }, [aiEnabled]);

  // ── Démarrage automatique ──
  useEffect(() => {
    if (!open || !aiEnabled || conversationId || starting || startError) return;
    setStarting(true);
    setStartError(false);
    fetch("/api/site-agent/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ forceNew: false }),
    })
      .then((r) => {
        if (!r.ok) throw new Error(`start ${r.status}`);
        return r.json();
      })
      .then((data) => {
        setConversationId(data.conversationId);
        setInitialMessages(data.messages ?? []);
      })
      .catch((err) => {
        console.error("[site-agent] start failed:", err);
        setStartError(true);
      })
      .finally(() => setStarting(false));
  }, [open, aiEnabled, conversationId, starting, startError]);

  // ── Charger l'historique à l'ouverture du panneau ou du menu historique ──
  useEffect(() => {
    if (!open || !aiEnabled) return;
    refreshHistory();
  }, [open, aiEnabled, conversationId, showHistory, refreshHistory]);

  // ── Actions ──
  async function handleNewChat() {
    if (starting) return;
    setTab("chat");
    setShowHistory(false);
    setStarting(true);
    setStartError(false);
    try {
      const res = await fetch("/api/site-agent/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceNew: true }),
      });
      if (!res.ok) throw new Error(`new chat ${res.status}`);
      const data = await res.json();
      setInitialMessages([]);
      setConversationId(data.conversationId);
    } catch (err) {
      console.error("[site-agent] new chat failed:", err);
      setStartError(true);
    } finally {
      setStarting(false);
    }
  }

  async function loadConversation(id: string) {
    if (starting) return;
    setTab("chat");
    if (id === conversationId) {
      setShowHistory(false);
      return;
    }
    setStarting(true);
    setStartError(false);
    try {
      const res = await fetch(
        `/api/site-agent/start?conversationId=${encodeURIComponent(id)}`
      );
      if (!res.ok) throw new Error(`load ${res.status}`);
      const data = await res.json();
      setConversationId(data.conversationId);
      setInitialMessages(data.messages ?? []);
      setShowHistory(false);
    } catch (err) {
      console.error("[site-agent] load conversation failed:", err);
      setStartError(true);
    } finally {
      setStarting(false);
    }
  }

  const contextFaqIds = CONTEXT_SUGGESTIONS[currentPath] ?? [];

  const suggestions: FaqItem[] = useMemo(() => {
    if (query.trim()) return searchFaq(query, 6).map((r) => r.item);
    if (contextFaqIds.length > 0) {
      return contextFaqIds
        .map((id) => SITE_FAQ.find((f) => f.id === id))
        .filter(Boolean) as FaqItem[];
    }
    return SITE_FAQ.slice(0, 6);
  }, [query, contextFaqIds]);

  if (!open) return null;

  const showChat = aiEnabled && tab === "chat";
  const showFaq = !aiEnabled || tab === "faq";

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/20"
        onClick={onClose}
        aria-hidden
      />
      <div className="fixed bottom-4 right-4 z-50 w-[360px] max-w-[calc(100vw-2rem)] h-[560px] max-h-[calc(100vh-2rem)] rounded-2xl border bg-background shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="relative z-30 flex items-center justify-between border-b px-3 py-2 shrink-0 bg-background">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center">
              <MessageCircle className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-md font-semibold leading-tight">
                <span className="text-primary">Octavia</span> IA
              </p>
              <p className="text-[10px] text-muted-foreground">
                Assistante du site
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {aiEnabled && (
              <>
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  className={cn(
                    "rounded p-1.5 hover:bg-accent transition",
                    showHistory && "bg-accent"
                  )}
                  title="Historique"
                  aria-label="Historique des conversations"
                >
                  <History className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNewChat}
                  disabled={starting}
                  className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] font-medium hover:bg-accent transition disabled:opacity-50"
                  title="Nouvelle conversation"
                  aria-label="New Chat"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Chat</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1.5 hover:bg-accent"
              aria-label="Fermer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Panneau historique */}
        {aiEnabled && showHistory && (
          <div className="border-b bg-muted/30 max-h-56 overflow-y-auto shrink-0">
            <div className="px-3 py-2 flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
                Historique
              </p>
              <span className="text-[10px] text-muted-foreground">
                {historyList.length}
              </span>
            </div>
            {historyLoading ? (
              <p className="text-xs text-muted-foreground text-center py-4">
                Chargement…
              </p>
            ) : historyList.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">
                Aucune conversation.
              </p>
            ) : (
              <div className="px-2 pb-2 space-y-1">
                {historyList.map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => loadConversation(conv.id)}
                    className={cn(
                      "w-full text-left rounded-md px-2 py-1.5 text-xs transition hover:bg-accent",
                      conv.id === conversationId && "bg-accent"
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <MessageSquare className="h-3.5 w-3.5 mt-0.5 text-muted-foreground shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">
                          {conv.title ?? "Conversation"}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(conv.lastMessageAt).toLocaleDateString(
                            "fr-FR",
                            { day: "2-digit", month: "short" }
                          )}{" "}
                          · {conv.messageCount} msg
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        {aiEnabled && (
          <div className="flex border-b shrink-0">
            <button
              type="button"
              onClick={() => setTab("chat")}
              className={cn(
                "flex-1 py-2 text-xs font-medium transition",
                tab === "chat"
                  ? "border-b-2 border-primary text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Chat
            </button>
            <button
              type="button"
              onClick={() => setTab("faq")}
              className={cn(
                "flex-1 py-2 text-xs font-medium transition",
                tab === "faq"
                  ? "border-b-2 border-primary text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              FAQ
            </button>
          </div>
        )}

        {/* Chat */}
        <div
          className={cn(
            "flex-1 flex flex-col overflow-hidden",
            showChat ? "flex" : "hidden"
          )}
        >
          {starting ? (
            <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
              Connexion…
            </div>
          ) : startError ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 p-4 text-center">
              <WifiOff className="h-8 w-8 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">
                Impossible de démarrer la conversation.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setStartError(false);
                  setConversationId(null);
                }}
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" /> Réessayer
              </Button>
            </div>
          ) : conversationId ? (
            <ChatTab
              key={conversationId}
              conversationId={conversationId}
              initialMessages={initialMessages}
              suggestions={suggestions}
              onMessageSent={refreshHistory}
            />
          ) : null}
        </div>

        {/* FAQ */}
        <div
          className={cn(
            "flex-1 flex flex-col overflow-hidden",
            showFaq ? "flex" : "hidden"
          )}
        >
          <FaqTab
            query={query}
            onQueryChange={setQuery}
            suggestions={suggestions}
            onClose={onClose}
          />
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════
// FAQ Tab
// ════════════════════════════════════════════════
function FaqTab({
  query,
  onQueryChange,
  suggestions,
  onClose,
}: {
  query: string;
  onQueryChange: (v: string) => void;
  suggestions: FaqItem[];
  onClose: () => void;
}) {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Chercher une aide..."
            className="pl-8 h-8 text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-2">
        {suggestions.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-6">
            Aucune réponse. Essayez avec d&apos;autres mots.
          </p>
        )}
        {suggestions.map((item) => (
          <details key={item.id} className="rounded-lg border bg-card p-2 group">
            <summary className="cursor-pointer text-xs font-medium list-none flex items-start justify-between gap-2">
              <span>{item.question}</span>
              <span className="text-muted-foreground group-open:rotate-90 transition">
                ›
              </span>
            </summary>
            <div className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              {item.answer}
              {item.href && (
                <Link
                  href={item.href}
                  onClick={onClose}
                  className="mt-1 inline-flex items-center gap-1 text-primary hover:underline"
                >
                  Ouvrir <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>
          </details>
        ))}
      </div>

      <div className="border-t px-3 py-2 text-[10px] text-muted-foreground text-center">
        Une question plus complexe ? Ouvrez l&apos;onglet Chat.
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════
// Chat Tab (v5)
// ════════════════════════════════════════════════
function ChatTab({
  conversationId,
  initialMessages,
  suggestions,
  onMessageSent,
}: {
  conversationId: string;
  initialMessages: UIMessage[];
  suggestions: FaqItem[];
  onMessageSent?: () => void;
}) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, error, stop, regenerate } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/site-agent",
      body: { conversationId },
    }),
    messages: initialMessages,
    onFinish: () => {
      onMessageSent?.();
    },
    onError: (err) => {
      console.error("[chat] error:", err);
    },
  });

  const isLoading = status === "streaming" || status === "submitted";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  function getTextContent(message: UIMessage): string {
    const parts = message.parts ?? [];
    return parts
      .filter((p: any) => p.type === "text")
      .map((p: any) => p.text)
      .join("");
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput("");
  }

  function handleSuggestion(text: string) {
    if (isLoading) return;
    sendMessage({ text });
  }

  const isRateLimited = error?.message?.toLowerCase().includes("limite");
  const canRetry = !!error && !isRateLimited;
  const errorMessage = !error
    ? null
    : error.message && error.message.length > 5
      ? error.message.slice(0, 200)
      : "Erreur IA temporaire. Réessayez.";

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {messages.length === 0 && (
          <div className="space-y-3">
            <div className="rounded-lg bg-primary/5 border border-primary/20 p-3">
              <p className="text-xs">
                Bonjour 👋 Je suis <span className="font-bold">Octavia IA</span>{" "}
                , votre assistante sur le site. Je peux vous renseigner sur les
                étudiants, projets, articles, portfolios, comité et
                contributions. Comment puis-je vous aider ?
              </p>
            </div>
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground px-1">
              Suggestions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.slice(0, 4).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSuggestion(s.question)}
                  disabled={isLoading}
                  className="text-[11px] rounded-full border bg-card px-2.5 py-1 hover:bg-accent transition disabled:opacity-50"
                >
                  {s.question}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => {
          const text = getTextContent(m);
          const isUser = m.role === "user";
          return (
            <div
              key={m.id}
              className={cn("flex", isUser ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-3 py-1.5 text-xs",
                  isUser
                    ? "bg-primary text-primary-foreground whitespace-pre-wrap"
                    : "bg-muted"
                )}
              >
                {isUser ? (
                  text
                ) : text ? (
                  <MarkdownContent content={text} />
                ) : (
                  "…"
                )}
              </div>
            </div>
          );
        })}

        {isLoading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-2xl px-3 py-1.5 text-xs">
              <span className="inline-flex gap-1">
                <span className="w-1 h-1 rounded-full bg-foreground/40 animate-bounce" />
                <span className="w-1 h-1 rounded-full bg-foreground/40 animate-bounce [animation-delay:0.15s]" />
                <span className="w-1 h-1 rounded-full bg-foreground/40 animate-bounce [animation-delay:0.3s]" />
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-2 text-[11px] text-destructive flex items-start justify-between gap-2">
            <span className="flex-1 break-words">{errorMessage}</span>
            {canRetry && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => regenerate()}
                className="h-6 px-2 text-[10px] shrink-0"
              >
                <RefreshCw className="h-3 w-3 mr-1" /> Réessayer
              </Button>
            )}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleFormSubmit}
        className="border-t p-2 flex gap-1.5 shrink-0"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Votre question…"
          disabled={isLoading}
          className="h-8 text-sm"
        />
        {isLoading ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => stop()}
            className="h-8 px-2"
            title="Arrêter"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        ) : (
          <Button
            type="submit"
            size="sm"
            disabled={!input.trim()}
            className="h-8 w-8 p-0"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        )}
      </form>
    </div>
  );
}