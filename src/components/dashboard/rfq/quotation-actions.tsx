"use client";

import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { respondToQuotation } from "@/actions/rfq";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useI18n } from "@/lib/i18n/provider";
import { translateKey } from "@/lib/i18n/translate";
import { interpolate } from "@/lib/utils";

export function QuotationActions({ quotationId, supplier, quantity, price, total }: { quotationId: string; supplier: string; quantity: string; price: string; total: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const respond = async (accept: boolean) => {
    const res = await respondToQuotation(quotationId, accept);
    if (res.ok) {
      toast.success(accept ? t.inquiries.acceptedToast : t.inquiries.rejectedToast);
      if (accept && res.data?.orderId) router.push(`/dashboard/orders/${res.data.orderId}`);
      router.refresh();
      return true;
    }
    toast.error(translateKey(t, res.error));
    router.refresh();
    return true;
  };
  return (
    <div className="flex flex-wrap gap-2">
      <ConfirmDialog
        trigger={
          <Button size="sm">
            <Check /> {t.inquiries.accept}
          </Button>
        }
        title={t.inquiries.acceptTitle}
        description={interpolate(t.inquiries.acceptDesc, { supplier, quantity, price, total })}
        confirmLabel={t.inquiries.accept}
        tone="primary"
        onConfirm={() => respond(true)}
      />
      <ConfirmDialog
        trigger={
          <Button size="sm" variant="secondary">
            <X /> {t.inquiries.reject}
          </Button>
        }
        title={t.inquiries.rejectTitle}
        description={t.inquiries.rejectDesc}
        confirmLabel={t.inquiries.reject}
        onConfirm={() => respond(false)}
      />
    </div>
  );
}
