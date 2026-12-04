import { Compass } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { localizePath } from "@/lib/i18n/routing";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t, locale } = await getI18n();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-surface/60 px-6 text-center">
      <Logo href={localizePath("/", locale)} className="mb-10" />
      <span className="flex size-12 items-center justify-center rounded-xl border border-border bg-white text-subtle shadow-xs">
        <Compass className="size-6" aria-hidden />
      </span>
      <p className="mt-6 text-sm font-semibold text-primary">404</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">{t.common.notFoundTitle}</h1>
      <p className="mt-2 max-w-md text-sm text-muted">{t.common.notFoundDesc}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link href={localizePath("/", locale)}>{t.common.goHome}</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href={localizePath("/marketplace", locale)}>{t.nav.marketplace}</Link>
        </Button>
      </div>
    </div>
  );
}
