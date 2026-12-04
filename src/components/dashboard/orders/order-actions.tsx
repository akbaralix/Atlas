"use client";

import { RefreshCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { reorder, updateOrderStatus } from "@/actions/orders";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Textarea } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { translateKey } from "@/lib/i18n/translate";
import type { OrderStatus } from "@/lib/types";
import { interpolate } from "@/lib/utils";

export function OrderStatusControl({ orderId, next }: { orderId: string; next: OrderStatus[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  const [active, setActive] = useState<OrderStatus | null>(null);

  if (next.length === 0) return <p className="text-[13px] text-muted">{t.orders.noActions}</p>;

  return (
    <div className="space-y-3">
      <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} placeholder={t.orders.notePlaceholder} aria-label={t.orders.notePlaceholder} />
      <div className="flex flex-wrap gap-2">
        {next.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={s === "cancelled" ? "danger-ghost" : "primary"}
            loading={pending && active === s}
            disabled={pending}
            onClick={() => {
              setActive(s);
              startTransition(async () => {
                const res = await updateOrderStatus(orderId, s, note);
                if (res.ok) {
                  toast.success(t.orders.statusUpdated);
                  setNote("");
                  router.refresh();
                } else toast.error(translateKey(t, res.error));
              });
            }}
          >
            {interpolate(t.orders.markAs, { status: t.status.order[s] })}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function ReorderButton({ orderId, supplier }: { orderId: string; supplier: string }) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <ConfirmDialog
      trigger={
        <Button variant="secondary" size="sm">
          <RefreshCcw /> {t.orders.reorder}
        </Button>
      }
      title={t.orders.reorderTitle}
      description={interpolate(t.orders.reorderDesc, { supplier })}
      confirmLabel={t.orders.reorder}
      tone="primary"
      onConfirm={async () => {
        const res = await reorder(orderId);
        if (res.ok && res.data) {
          toast.success(t.orders.reordered);
          router.push(`/dashboard/orders/${res.data.orderId}`);
          return true;
        }
        if (!res.ok) toast.error(translateKey(t, res.error));
        return false;
      }}
    />
  );
}
