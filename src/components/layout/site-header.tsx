"use client";

import { ArrowRight, LayoutDashboard, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n, useLocalePath } from "@/lib/i18n/provider";
import { splitLocale } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";

export function SiteHeader({ isAuthed }: { isAuthed: boolean }) {
  const { t } = useI18n();
  const lp = useLocalePath();
  const pathname = usePathname();
  const basePath = splitLocale(pathname).path;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const [navPath, setNavPath] = useState(pathname);
  if (pathname !== navPath) {
    setNavPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "/marketplace", label: t.nav.marketplace },
    { href: "/suppliers", label: t.nav.suppliers },
    { href: "/#how-it-works", label: t.nav.howItWorks },
    { href: "/#manufacturers", label: t.nav.forManufacturers },
    { href: "/#buyers", label: t.nav.forBuyers },
  ].map((l) => ({ ...l, path: l.href, href: lp(l.href) }));

  const isActive = (href: string) => !href.includes("#") && (basePath === href || basePath.startsWith(`${href}/`));

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b backdrop-blur-xl transition-all duration-300",
        scrolled || open ? "border-border/80 bg-white/75 shadow-[0_1px_12px_-6px_rgb(13_11_38/0.12)]" : "border-transparent bg-white/40",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Logo href={lp("/")} />
        <nav className="hidden flex-1 items-center justify-center gap-0.5 lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-full px-3.5 py-2 text-[13.5px] font-medium transition-colors",
                isActive(l.path) ? "bg-surface-2 text-foreground" : "text-muted hover:bg-surface-2/70 hover:text-foreground",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <LanguageSwitcher compact className="hidden sm:inline-flex" />
          {isAuthed ? (
            <Button asChild size="sm" className="hidden rounded-full px-4 sm:inline-flex">
              <Link href="/dashboard">
                <LayoutDashboard aria-hidden /> {t.nav.dashboard}
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link href="/login">{t.nav.signIn}</Link>
              </Button>
              <Button asChild size="sm" className="group hidden rounded-full px-4 sm:inline-flex">
                <Link href="/register">
                  {t.nav.getStarted} <ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <div id="mobile-nav" className="animate-drop border-t border-border bg-white px-4 pb-6 pt-3 lg:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-md px-2 py-2.5 text-[15px] font-medium text-foreground hover:bg-surface">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <LanguageSwitcher />
          </div>
          <div className="mt-4 grid gap-2">
            {isAuthed ? (
              <Button asChild>
                <Link href="/dashboard">{t.nav.dashboard}</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="secondary">
                  <Link href="/login">{t.nav.signIn}</Link>
                </Button>
                <Button asChild>
                  <Link href="/register">{t.nav.getStarted}</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
