"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useI18n, useLocalePath } from "@/lib/i18n/provider";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  const lp = useLocalePath();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl border border-[#f6d0d0] bg-danger-soft text-danger">
        <AlertTriangle className="size-6" aria-hidden />
      </span>
      <h1 className="mt-6 text-xl font-semibold tracking-tight text-foreground">{t.common.errorTitle}</h1>
      <p className="mt-2 max-w-md text-sm text-muted">{t.common.errorDesc}</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-subtle">{error.digest}</p>}
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Button onClick={reset}>{t.common.retry}</Button>
        <Button asChild variant="secondary">
          <Link href={lp("/")}>{t.common.goHome}</Link>
        </Button>
      </div>
    </div>
  );
}
