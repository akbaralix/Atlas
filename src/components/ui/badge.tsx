import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium",
  {
    variants: {
      tone: {
        neutral: "border-border bg-surface text-muted",
        primary: "border-[#dcd6ff] bg-primary-soft text-primary",
        success: "border-[#cfeedd] bg-success-soft text-success",
        warning: "border-[#f6e3b4] bg-warning-soft text-warning",
        danger: "border-[#f6d0d0] bg-danger-soft text-danger",
        info: "border-[#c9e6f7] bg-info-soft text-info",
        dark: "border-navy bg-navy text-white",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["tone"]>;

export function Badge({
  className,
  tone,
  dot,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants> & { dot?: boolean }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-80" aria-hidden />}
      {props.children}
    </span>
  );
}

const STATUS_TONES: Record<string, BadgeTone> = {
  // products
  draft: "neutral",
  published: "success",
  // rfq / quotations
  pending: "warning",
  quoted: "info",
  accepted: "success",
  rejected: "danger",
  expired: "neutral",
  // orders
  pending_confirmation: "warning",
  confirmed: "info",
  in_production: "primary",
  ready_for_shipment: "primary",
  shipped: "info",
  completed: "success",
  cancelled: "danger",
  // customers
  new_lead: "info",
  contacted: "neutral",
  negotiating: "warning",
  converted: "success",
  inactive: "neutral",
};

export function StatusBadge({ status, label, className }: { status: string; label: string; className?: string }) {
  return (
    <Badge tone={STATUS_TONES[status] ?? "neutral"} dot className={className}>
      {label}
    </Badge>
  );
}

export function SampleBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border border-dashed border-border-strong bg-white/90 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-subtle",
        className,
      )}
    >
      {label}
    </span>
  );
}
