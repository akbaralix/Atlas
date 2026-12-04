import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/shell";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { NO_INDEX } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";
import type { Notification } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.nav.dashboard, robots: NO_INDEX };
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  const supabase = await createClient();
  const role = session.profile.role;

  const [{ data: notifications }, { data: conversations }, inquiryCount] = await Promise.all([
    supabase.from("notifications").select("*").eq("user_id", session.userId).order("created_at", { ascending: false }).limit(15),
    supabase.from("conversations").select("id"),
    role === "supplier"
      ? supabase.from("rfqs").select("id", { count: "exact", head: true }).eq("status", "pending").then((r) => r.count ?? 0)
      : supabase.from("quotations").select("id", { count: "exact", head: true }).eq("status", "pending").then((r) => r.count ?? 0),
  ]);

  let unreadMessages = 0;
  const convIds = (conversations ?? []).map((c: { id: string }) => c.id);
  if (convIds.length) {
    const { count } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .in("conversation_id", convIds)
      .neq("sender_id", session.userId)
      .is("read_at", null);
    unreadMessages = count ?? 0;
  }

  return (
    <DashboardShell
      user={{
        name: session.profile.full_name || session.email || "",
        email: session.email,
        role,
        companyName: session.company?.name ?? null,
        companyLogo: session.company?.logo_url ?? null,
      }}
      notifications={(notifications as Notification[]) ?? []}
      badges={{ messages: unreadMessages, inquiries: inquiryCount }}
    >
      {children}
    </DashboardShell>
  );
}
