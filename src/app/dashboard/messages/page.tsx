import { MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChatThread } from "@/components/dashboard/messages/chat-thread";
import { Card } from "@/components/ui/card";
import { Avatar, EmptyState, PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth";
import { countryName, formatRelative } from "@/lib/i18n/format";
import { getDictionary, getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { Message } from "@/lib/types";
import { cn, firstParam } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).messages.title };
}

type ConvRow = {
  id: string;
  buyer_id: string;
  supplier_company_id: string;
  last_message_at: string | null;
  created_at: string;
  supplier: { id: string; name: string; country: string; logo_url: string | null } | null;
  buyer: { full_name: string | null; company: { name: string; country: string } | null } | null;
  product: { title: string } | null;
};

export default async function MessagesPage({ searchParams }: PageProps<"/dashboard/messages">) {
  const [session, { t, locale }] = await Promise.all([requireUser("/dashboard/messages"), getI18n()]);
  const isSupplier = session.profile.role === "supplier";
  const selectedParam = firstParam((await searchParams).c);
  const supabase = await createClient();

  const { data } = await supabase
    .from("conversations")
    .select(
      "id, buyer_id, supplier_company_id, last_message_at, created_at, supplier:companies!conversations_supplier_company_id_fkey(id, name, country, logo_url), buyer:profiles!conversations_buyer_id_fkey(full_name, company:companies!profiles_company_id_fkey(name, country)), product:products(title)",
    )
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .limit(100);
  const conversations = (data ?? []) as unknown as ConvRow[];
  const ids = conversations.map((c) => c.id);

  const { data: recent } = ids.length
    ? await supabase.from("messages").select("id, conversation_id, sender_id, body, read_at, created_at").in("conversation_id", ids).order("created_at", { ascending: false }).limit(500)
    : { data: [] as Message[] };
  const preview = new Map<string, Message>();
  const unread = new Map<string, number>();
  for (const m of (recent ?? []) as Message[]) {
    if (!preview.has(m.conversation_id)) preview.set(m.conversation_id, m);
    if (m.sender_id !== session.userId && !m.read_at) unread.set(m.conversation_id, (unread.get(m.conversation_id) ?? 0) + 1);
  }

  const selected = conversations.find((c) => c.id === selectedParam) ?? null;
  let thread: Message[] = [];
  if (selected) {
    const { data: msgs } = await supabase.from("messages").select("*").eq("conversation_id", selected.id).order("created_at", { ascending: false }).limit(200);
    thread = ((msgs ?? []) as Message[]).reverse();
  }

  const counterpart = (c: ConvRow) =>
    isSupplier
      ? { name: c.buyer?.company?.name ?? c.buyer?.full_name ?? "—", logo: null, subtitle: [c.buyer?.company ? c.buyer.full_name : null, c.buyer?.company ? countryName(c.buyer.company.country, locale) : null].filter(Boolean).join(" · ") }
      : { name: c.supplier?.name ?? "—", logo: c.supplier?.logo_url ?? null, subtitle: c.supplier ? countryName(c.supplier.country, locale) : "" };

  return (
    <>
      <PageHeader title={t.messages.title} description={t.messages.subtitle} className={cn(selected && "hidden md:flex")} />
      {conversations.length === 0 ? (
        <Card>
          <EmptyState icon={MessageSquare} title={t.messages.empty} description={isSupplier ? t.messages.emptyDescSupplier : t.messages.emptyDescBuyer} />
        </Card>
      ) : (
        <Card className="grid h-[calc(100dvh-11rem)] min-h-[480px] overflow-hidden md:grid-cols-[300px_1fr] lg:grid-cols-[340px_1fr]">
          <ul className={cn("min-h-0 divide-y divide-border overflow-y-auto border-border scrollbar-thin md:border-r", selected && "hidden md:block")}>
            {conversations.map((c) => {
              const cp = counterpart(c);
              const last = preview.get(c.id);
              const count = unread.get(c.id) ?? 0;
              return (
                <li key={c.id}>
                  <Link
                    href={`/dashboard/messages?c=${c.id}`}
                    aria-current={c.id === selected?.id ? "page" : undefined}
                    className={cn("flex gap-3 px-4 py-3.5 transition-colors hover:bg-surface/70", c.id === selected?.id && "bg-primary-soft/70")}
                  >
                    <Avatar name={cp.name} src={cp.logo} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className={cn("truncate text-sm", count ? "font-semibold text-foreground" : "font-medium text-foreground")}>{cp.name}</p>
                        {last && <span className="shrink-0 text-[11px] text-subtle">{formatRelative(last.created_at, locale)}</span>}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <p className={cn("min-w-0 flex-1 truncate text-[13px]", count ? "text-foreground" : "text-muted")}>
                          {last ? `${last.sender_id === session.userId ? `${t.messages.you}: ` : ""}${last.body}` : c.product?.title ?? "—"}
                        </p>
                        {count > 0 && <span className="rounded-full bg-primary px-1.5 text-[11px] font-semibold tabular-nums text-white">{count}</span>}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className={cn("min-h-0", !selected && "hidden md:block")}>
            {selected ? (
              <ChatThread
                conversationId={selected.id}
                initialMessages={thread}
                meId={session.userId}
                counterpart={counterpart(selected)}
                counterpartHref={isSupplier ? undefined : `/suppliers/${selected.supplier_company_id}`}
                productTitle={selected.product?.title}
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <EmptyState icon={MessageSquare} title={t.messages.selectConversation} description={t.messages.selectConversationDesc} />
              </div>
            )}
          </div>
        </Card>
      )}
    </>
  );
}
