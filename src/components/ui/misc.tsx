import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import * as React from "react";
import { cn, initials } from "@/lib/utils";
import { isOptimizableImage } from "@/lib/images";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-md bg-surface-2", className)} {...props} />;
}

export function Separator({ className }: { className?: string }) {
  return <div role="separator" className={cn("h-px w-full bg-border", className)} />;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center", compact ? "px-4 py-8" : "px-6 py-14", className)}>
      <div className="mb-4 flex size-11 items-center justify-center rounded-xl border border-border bg-surface text-subtle shadow-xs">
        <Icon className="size-5" aria-hidden />
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const AVATAR_TONES = [
  "bg-[#f1efff] text-[#2203fc]",
  "bg-[#eef2ff] text-[#4338ca]",
  "bg-[#fdf2e9] text-[#b45309]",
  "bg-[#f1f5f9] text-[#334155]",
  "bg-[#fdf2f8] text-[#be185d]",
  "bg-[#ecfeff] text-[#0e7490]",
];

export function Avatar({
  name,
  src,
  size = 40,
  className,
  rounded = "lg",
}: {
  name: string | null | undefined;
  src?: string | null;
  size?: number;
  className?: string;
  rounded?: "lg" | "full";
}) {
  const tone = AVATAR_TONES[(name ?? "").split("").reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  const radius = rounded === "full" ? "rounded-full" : "rounded-lg";
  if (src) {
    return (
      <span
        className={cn("relative inline-block shrink-0 overflow-hidden border border-border bg-white", radius, className)}
        style={{ width: size, height: size }}
      >
        <Image src={src} alt={name ?? ""} fill sizes={`${size}px`} className="object-contain p-0.5" unoptimized={!isOptimizableImage(src)} />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 select-none items-center justify-center font-semibold", radius, tone, className)}
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
    >
      {initials(name)}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-[22px]">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Notice({
  icon: Icon,
  tone = "neutral",
  title,
  children,
  className,
}: {
  icon?: LucideIcon;
  tone?: "neutral" | "warning" | "info" | "danger" | "primary";
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: "border-border bg-surface text-muted",
    warning: "border-[#f6e3b4] bg-warning-soft text-[#92400e]",
    info: "border-[#c9e6f7] bg-info-soft text-[#075985]",
    danger: "border-[#f6d0d0] bg-danger-soft text-[#991b1b]",
    primary: "border-[#dcd6ff] bg-primary-soft text-[#1a02c9]",
  } as const;
  return (
    <div role="note" className={cn("flex gap-3 rounded-lg border px-4 py-3 text-[13px] leading-relaxed", tones[tone], className)}>
      {Icon && <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />}
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}

export function DefinitionList({ items, className }: { items: { label: string; value: React.ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-border", className)}>
      {items.map((item) => (
        <div key={item.label} className="flex items-start justify-between gap-6 py-2.5 text-sm">
          <dt className="shrink-0 text-muted">{item.label}</dt>
          <dd className="min-w-0 text-right font-medium text-foreground [overflow-wrap:anywhere]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
