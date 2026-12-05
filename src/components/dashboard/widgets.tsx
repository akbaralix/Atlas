import type { LucideIcon } from "lucide-react";
import { ArrowRight, Building2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

export function StatCard({ label, value, hint, icon: Icon, href }: { label: string; value: string | number; hint?: string; icon: LucideIcon; href?: string }) {
  const body = (
    <Card className={cn("h-full p-5 transition-all duration-500 ease-spring", href && "hover:-translate-y-1 hover:border-primary/20 hover:shadow-elevated")}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-[28px] font-semibold leading-none tracking-tight tabular-nums text-foreground">{value}</p>
      {hint && <p className="mt-2 text-xs text-subtle">{hint}</p>}
    </Card>
  );
  return href ? (
    <Link href={href} className="block rounded-xl focus-visible:outline-2">
      {body}
    </Link>
  ) : (
    body
  );
}

export function ViewAllLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
      {label} <ArrowRight className="size-3.5" aria-hidden />
    </Link>
  );
}

export function SetupCompanyCard({ t }: { t: Dictionary }) {
  return (
    <Card className="flex flex-col items-start gap-4 border-dashed p-6 sm:flex-row sm:items-center">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Building2 className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] font-semibold text-foreground">{t.dash.setupCompanyTitle}</h2>
        <p className="mt-1 text-sm text-muted">{t.dash.setupCompanyDesc}</p>
      </div>
      <Button asChild>
        <Link href="/dashboard/company">{t.dash.setupCompanyCta}</Link>
      </Button>
    </Card>
  );
}

/** Simple monthly bar chart rendered from real counts (no chart library). */
export function MonthlyBars({ data, locale }: { data: { month: string; count: number }[]; locale: string }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <div className="flex h-40 items-end gap-3" role="img" aria-label={data.map((d) => `${d.month}: ${d.count}`).join(", ")}>
      {data.map((d) => (
        <div key={d.month} className="flex flex-1 flex-col items-center gap-2">
          <span className="text-xs font-medium tabular-nums text-foreground">{d.count || ""}</span>
          <div className="flex h-28 w-full items-end">
            <div className="w-full origin-bottom animate-grow bg-brand rounded-t-md" style={{ height: `${Math.max(d.count ? 6 : 2, (d.count / max) * 100)}%`, opacity: d.count ? 1 : 0.25 }} />
          </div>
          <span className="text-xs capitalize text-subtle">{new Intl.DateTimeFormat(locale, { month: "short" }).format(new Date(`${d.month}-15T12:00:00Z`))}</span>
        </div>
      ))}
    </div>
  );
}
