import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn, interpolate } from "@/lib/utils";

/** Link-based pagination that preserves the current search params. */
export function Pagination({
  page,
  totalPages,
  basePath,
  params,
  labels,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params: Record<string, string | undefined>;
  labels: { previous: string; next: string; page: string };
}) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && k !== "page" && sp.set(k, v));
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const linkClass =
    "inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-surface";
  return (
    <nav className="mt-8 flex items-center justify-between gap-4" aria-label="Pagination">
      {page > 1 ? (
        <Link href={href(page - 1)} className={linkClass}>
          <ChevronLeft className="size-4" aria-hidden /> {labels.previous}
        </Link>
      ) : (
        <span className={cn(linkClass, "pointer-events-none opacity-40")} aria-disabled>
          <ChevronLeft className="size-4" aria-hidden /> {labels.previous}
        </span>
      )}
      <span className="text-sm text-muted">{interpolate(labels.page, { page, total: totalPages })}</span>
      {page < totalPages ? (
        <Link href={href(page + 1)} className={linkClass}>
          {labels.next} <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={cn(linkClass, "pointer-events-none opacity-40")} aria-disabled>
          {labels.next} <ChevronRight className="size-4" aria-hidden />
        </span>
      )}
    </nav>
  );
}
