import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { localizePath } from "@/lib/i18n/routing";
import { interpolate } from "@/lib/utils";
import { Logo } from "./logo";

export async function SiteFooter() {
  const { t, locale } = await getI18n();
  const lp = (p: string) => localizePath(p, locale);
  const columns = [
    {
      title: t.footer.product,
      links: [
        { href: lp("/marketplace"), label: t.nav.marketplace },
        { href: lp("/suppliers"), label: t.nav.suppliers },
        { href: lp("/#how-it-works"), label: t.footer.howItWorks },
      ],
    },
    {
      title: t.footer.company,
      links: [
        { href: lp("/#manufacturers"), label: t.nav.forManufacturers },
        { href: lp("/#buyers"), label: t.nav.forBuyers },
      ],
    },
    {
      title: t.footer.account,
      links: [
        { href: "/login", label: t.nav.signIn },
        { href: "/register", label: t.nav.getStarted },
        { href: "/dashboard", label: t.nav.dashboard },
      ],
    },
  ];
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-border bg-surface">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-72 w-[48rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div className="max-w-xs">
          <Logo href={lp("/")} />
          <p className="mt-4 text-sm leading-relaxed text-muted">{t.footer.description}</p>
          <p className="mt-3 text-[13px] font-medium text-foreground">{t.common.tagline}</p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle">{col.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-muted transition-colors hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="relative border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>{interpolate(t.footer.rights, { year: new Date().getFullYear() })}</p>
          <p>{t.footer.demoNote}</p>
        </div>
      </div>
    </footer>
  );
}
