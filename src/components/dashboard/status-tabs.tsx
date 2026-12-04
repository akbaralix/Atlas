import Link from "next/link";
import { cn } from "@/lib/utils";

/** Link-based filter tabs (server-rendered, keep other query params out for simplicity). */
export function StatusTabs({ base, current, options, param = "status" }: { base: string; current?: string; options: { value: string; label: string; count?: number }[]; param?: string }) {
  return (
    <nav className="-mx-1 mb-4 flex gap-1 overflow-x-auto px-1 pb-1 scrollbar-thin" aria-label="Filter">
      {options.map((o) => {
        const active = (current ?? "") === o.value;
        const href = o.value ? `${base}?${param}=${encodeURIComponent(o.value)}` : base;
        return (
          <Link
            key={o.value || "all"}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
              active ? "bg-navy text-white" : "text-muted hover:bg-white hover:text-foreground",
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", active ? "bg-white/20" : "bg-surface-2 text-subtle")}>{o.count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
