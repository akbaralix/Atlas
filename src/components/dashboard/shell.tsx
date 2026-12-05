"use client";

import { Bell, LogOut, Menu, MessageSquare, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { markNotificationsRead } from "@/actions/notifications";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Logo } from "@/components/layout/logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/ui/misc";
import { formatRelative } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/provider";
import type { Notification, Role } from "@/lib/types";
import { cn, interpolate } from "@/lib/utils";
import { dashboardNav } from "./nav";

export interface ShellUser {
  name: string;
  email: string | null;
  role: Role;
  companyName: string | null;
  companyLogo: string | null;
}

export function DashboardShell({
  user,
  notifications,
  badges,
  children,
}: {
  user: ShellUser;
  notifications: Notification[];
  badges: { messages: number; inquiries: number };
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navPath, setNavPath] = useState(pathname);
  if (pathname !== navPath) {
    setNavPath(pathname);
    setMobileOpen(false);
  }
  const groups = dashboardNav(user.role, t, badges);
  // The messages page has no page header (the chat uses the full height), so its title sits in the top bar.
  const topBarTitle = pathname === "/dashboard/messages" || pathname.startsWith("/dashboard/messages/") ? t.messages.title : null;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Logo href="/dashboard" />
      </div>
      <div className="mx-3 mb-3 flex items-center gap-3 rounded-lg border border-border bg-white px-3 py-2.5">
        <Avatar name={user.companyName ?? user.name} src={user.companyLogo} size={32} />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-foreground">{user.companyName ?? user.name}</p>
          <p className="text-xs text-muted">{user.role === "supplier" ? t.dash.roleSupplier : t.dash.roleBuyer}</p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4 scrollbar-thin" aria-label="Dashboard">
        {groups.map((group, gi) => (
          <div key={gi} className={cn(gi > 0 && "mt-5 border-t border-border pt-5")}>
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-subtle">
              {gi === 0 ? t.dash.nav.workspace : t.dash.nav.account}
            </p>
            <ul className="space-y-0.5">
              {group.map((item) => {
                const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-all duration-300 ease-spring active:scale-[0.96]",
                        active ? "bg-white text-primary shadow-xs ring-1 ring-primary/15" : "text-muted hover:bg-white/70 hover:text-foreground",
                      )}
                    >
                      <item.icon className={cn("size-4 shrink-0", active ? "text-primary" : "text-subtle")} aria-hidden />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge ? (
                        <span key={item.badge} className="animate-pop rounded-full bg-primary px-1.5 py-px text-[11px] font-semibold tabular-nums text-white">{item.badge}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-dvh bg-surface/60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-surface lg:block">{sidebar}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 animate-fade-in bg-navy/40" onClick={() => setMobileOpen(false)} />
          <aside className="drawer-bleed absolute inset-y-0 left-0 w-72 animate-drawer max-w-[85vw] border-r border-border bg-surface shadow-overlay">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-subtle hover:bg-surface-2"
              aria-label={t.nav.closeMenu}
            >
              <X className="size-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-white/85 px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            className="-ml-1 rounded-md p-2 text-muted hover:bg-surface-2 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label={t.nav.openMenu}
          >
            <Menu className="size-5" />
          </button>
          {topBarTitle && (
            <p className="flex min-w-0 items-center gap-2.5 text-[15px] font-semibold text-foreground">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <MessageSquare className="size-4" aria-hidden />
              </span>
              <span className="truncate">{topBarTitle}</span>
            </p>
          )}
          <div className="ml-auto flex items-center gap-1">
            <LanguageSwitcher compact />
            <NotificationsMenu notifications={notifications} />
            <UserMenu user={user} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

function NotificationsMenu({ notifications }: { notifications: Notification[] }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const unread = notifications.filter((n) => !n.read_at).length;

  const text = (n: Notification) => {
    const data = { ...n.data } as Record<string, string>;
    if (data.status && data.status in t.status.order) data.status = t.status.order[data.status as keyof typeof t.status.order];
    return interpolate(t.notifications.types[n.type] ?? n.type, data);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="relative rounded-lg p-2 text-muted transition-colors hover:bg-surface-2 hover:text-foreground data-[state=open]:bg-surface-2" aria-label={t.nav.notifications}>
        <Bell className="size-[18px]" aria-hidden />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 animate-pop rounded-full bg-danger ring-2 ring-white" aria-hidden />}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <p className="text-[13px] font-semibold text-foreground">{t.notifications.title}</p>
          {unread > 0 && (
            <button
              type="button"
              className="text-xs font-medium text-primary hover:underline"
              onClick={() => startTransition(async () => void (await markNotificationsRead()))}
            >
              {t.notifications.markAllRead}
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto p-1 scrollbar-thin">
          {notifications.length === 0 ? (
            <p className="px-3 py-8 text-center text-[13px] text-muted">{t.notifications.empty}</p>
          ) : (
            notifications.map((n) => (
              <DropdownMenuItem
                key={n.id}
                className="items-start gap-2.5 py-2.5"
                onSelect={() => {
                  if (!n.read_at) startTransition(async () => void (await markNotificationsRead([n.id])));
                  if (n.link) router.push(n.link);
                }}
              >
                <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", n.read_at ? "bg-transparent" : "bg-primary")} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className={cn("block leading-snug", n.read_at ? "text-muted" : "font-medium text-foreground")}>{text(n)}</span>
                  <span className="mt-0.5 block text-xs text-subtle">{formatRelative(n.created_at, locale)}</span>
                </span>
              </DropdownMenuItem>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu({ user }: { user: ShellUser }) {
  const { t } = useI18n();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="ml-1 rounded-full focus-visible:outline-2" aria-label={t.nav.account}>
        <Avatar name={user.name} size={32} rounded="full" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60">
        <DropdownMenuLabel className="pb-2">
          <span className="block truncate text-[13px] font-semibold text-foreground">{user.name}</span>
          {user.email && <span className="block truncate font-normal">{user.email}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/settings">
            <Settings /> {t.dash.nav.settings}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <form action="/auth/signout" method="post">
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOut /> {t.nav.signOut}
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
