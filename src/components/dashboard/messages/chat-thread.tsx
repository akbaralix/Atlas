"use client";

import { ArrowLeft, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { markConversationRead, sendMessage } from "@/actions/messages";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/misc";
import { formatDate, formatTime } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import { translateKey } from "@/lib/i18n/translate";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/lib/types";
import { cn, interpolate } from "@/lib/utils";

function mergeLists(a: Message[], b: Message[]): Message[] {
  const map = new Map(a.map((m) => [m.id, m]));
  for (const m of b) map.set(m.id, m);
  return [...map.values()].sort((x, y) => x.created_at.localeCompare(y.created_at));
}

export function ChatThread({
  conversationId,
  initialMessages,
  meId,
  counterpart,
  counterpartHref,
  productTitle,
}: {
  conversationId: string;
  initialMessages: Message[];
  meId: string;
  counterpart: { name: string; logo: string | null; subtitle?: string };
  counterpartHref?: string;
  productTitle?: string | null;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [body, setBody] = useState("");
  const [live, setLive] = useState(false);
  const [sending, startSend] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);
  const lastSeen = useRef(initialMessages.at(-1)?.created_at ?? new Date(0).toISOString());

  const merge = useCallback((incoming: Message[]) => {
    if (!incoming.length) return;
    setMessages((prev) => mergeLists(prev, incoming));
  }, []);

  // Reset when switching conversations; merge when the server sends a fresh list.
  const [syncedInitial, setSyncedInitial] = useState(initialMessages);
  if (syncedInitial !== initialMessages) {
    setSyncedInitial(initialMessages);
    setMessages((prev) => (prev[0]?.conversation_id === conversationId ? mergeLists(prev, initialMessages) : initialMessages));
  }
  useEffect(() => {
    lastSeen.current = messages.at(-1)?.created_at ?? new Date(0).toISOString();
  }, [messages]);

  // Mark as read on open and whenever new incoming messages arrive.
  const incomingCount = messages.filter((m) => m.sender_id !== meId).length;
  useEffect(() => {
    markConversationRead(conversationId).then(() => router.refresh());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, incomingCount]);

  // Supabase Realtime subscription, with polling as a fallback.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, (payload: { new: unknown }) =>
        merge([payload.new as Message]),
      )
      .subscribe((status: string) => setLive(status === "SUBSCRIBED"));
    const poll = setInterval(async () => {
      const { data } = await supabase.from("messages").select("*").eq("conversation_id", conversationId).gt("created_at", lastSeen.current).order("created_at");
      if (data) merge(data as Message[]);
    }, 8000);
    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [conversationId, merge]);

  useLayoutEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  const submit = () => {
    const text = body.trim();
    if (!text) return;
    const fd = new FormData();
    fd.set("conversation_id", conversationId);
    fd.set("body", text);
    startSend(async () => {
      const res = await sendMessage(fd);
      if (res.ok && res.data) {
        setBody("");
        merge([res.data.message]);
      } else toast.error(res.ok ? t.messages.sendFailed : translateKey(t, res.error));
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Link href="/dashboard/messages" className="-ml-1 rounded-md p-1.5 text-muted hover:bg-surface-2 md:hidden" aria-label={t.common.back}>
          <ArrowLeft className="size-4" />
        </Link>
        <Avatar name={counterpart.name} src={counterpart.logo} size={36} />
        <div className="min-w-0 flex-1">
          {counterpartHref ? (
            <Link href={counterpartHref} className="block truncate text-sm font-semibold text-foreground hover:text-primary">
              {counterpart.name}
            </Link>
          ) : (
            <p className="truncate text-sm font-semibold text-foreground">{counterpart.name}</p>
          )}
          <p className="truncate text-xs text-muted">{productTitle ? interpolate(t.messages.aboutProduct, { product: productTitle }) : counterpart.subtitle}</p>
        </div>
        {live && (
          <span className="inline-flex items-center gap-1.5 text-xs text-success">
            <span className="size-1.5 rounded-full bg-success" aria-hidden /> {t.messages.live}
          </span>
        )}
      </div>
      <div ref={listRef} className="flex-1 space-y-1.5 overflow-y-auto bg-surface/40 px-4 py-4 scrollbar-thin" aria-live="polite">
        {messages.length === 0 && <p className="py-10 text-center text-sm text-muted">{t.messages.noMessages}</p>}
        {messages.map((m, i) => {
          const mine = m.sender_id === meId;
          const showDay = i === 0 || messages[i - 1].created_at.slice(0, 10) !== m.created_at.slice(0, 10);
          return (
            <div key={m.id}>
              {showDay && <p className="my-3 text-center text-xs font-medium text-subtle">{formatDate(m.created_at, locale)}</p>}
              <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div className={cn("max-w-[80%] animate-pop rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-xs", mine ? "origin-bottom-right rounded-br-md bg-primary text-white" : "origin-bottom-left rounded-bl-md border border-border bg-white text-foreground")}>
                  <p className="whitespace-pre-line [overflow-wrap:anywhere]">{m.body}</p>
                  <p className={cn("mt-0.5 text-right text-[11px]", mine ? "text-white/70" : "text-subtle")}>{formatTime(m.created_at, locale)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <form
        className="flex items-end gap-2 border-t border-border bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          maxLength={4000}
          placeholder={t.messages.placeholder}
          aria-label={t.messages.placeholder}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-lg border border-border bg-white px-3 py-2 text-sm text-foreground placeholder:text-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
        />
        <Button type="submit" size="icon" loading={sending} disabled={!body.trim()} aria-label={t.messages.send}>
          {!sending && <Send />}
        </Button>
      </form>
    </div>
  );
}
