"use client";

import { Heart, MessageSquare } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { toggleFavorite } from "@/actions/favorites";
import { startConversation } from "@/actions/messages";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { translateKey } from "@/lib/i18n/translate";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ContactSupplierButton({
  supplierCompanyId,
  productId,
  viewerRole,
  loginNext,
  label,
  ...buttonProps
}: {
  supplierCompanyId: string;
  productId?: string;
  viewerRole: Role | null | "anonymous";
  loginNext: string;
  label?: string;
} & ButtonProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const text = label ?? t.product.contactSupplier;

  if (viewerRole === "anonymous") {
    return (
      <Button asChild variant="secondary" {...buttonProps}>
        <Link href={`/login?next=${encodeURIComponent(loginNext)}`}>
          <MessageSquare aria-hidden /> {text}
        </Link>
      </Button>
    );
  }
  return (
    <Button
      variant="secondary"
      {...buttonProps}
      disabled={viewerRole !== "buyer"}
      title={viewerRole !== "buyer" ? t.product.supplierOnlyNotice : undefined}
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await startConversation({ supplierCompanyId, productId });
          if (res.ok && res.data) router.push(`/dashboard/messages?c=${res.data.conversationId}`);
          else if (!res.ok) toast.error(translateKey(t, res.error));
        })
      }
    >
      {!pending && <MessageSquare aria-hidden />} {text}
    </Button>
  );
}

export function FavoriteButton({
  productId,
  initialSaved,
  viewerRole,
  loginNext,
  className,
  iconOnly,
}: {
  productId: string;
  initialSaved: boolean;
  viewerRole: Role | null | "anonymous";
  loginNext: string;
  className?: string;
  iconOnly?: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();

  if (viewerRole === "supplier") return null;
  const label = saved ? t.product.saved : t.product.save;

  return (
    <Button
      variant="secondary"
      size={iconOnly ? "icon" : "md"}
      className={className}
      aria-pressed={saved}
      aria-label={iconOnly ? label : undefined}
      title={viewerRole === "anonymous" ? t.product.signInToSave : label}
      disabled={pending}
      onClick={() => {
        if (viewerRole === "anonymous") {
          router.push(`/login?next=${encodeURIComponent(loginNext)}`);
          return;
        }
        const next = !saved;
        setSaved(next);
        startTransition(async () => {
          const res = await toggleFavorite(productId);
          if (!res.ok) {
            setSaved(!next);
            toast.error(translateKey(t, res.error));
          } else {
            toast.success(res.data?.saved ? t.product.savedToast : t.product.removedToast);
          }
        });
      }}
    >
      <Heart key={String(saved)} className={cn(saved && "animate-pop fill-danger text-danger")} aria-hidden />
      {!iconOnly && label}
    </Button>
  );
}
