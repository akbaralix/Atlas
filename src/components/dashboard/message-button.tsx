"use client";

import { MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { startConversation } from "@/actions/messages";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { translateKey } from "@/lib/i18n/translate";

/** Opens (or creates) the conversation with a counterparty and navigates to it. */
export function MessageButton({
  supplierCompanyId,
  buyerId,
  productId,
  label,
  ...props
}: { supplierCompanyId?: string; buyerId?: string; productId?: string; label: string } & ButtonProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="secondary"
      {...props}
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await startConversation({ supplierCompanyId, buyerId, productId });
          if (res.ok && res.data) router.push(`/dashboard/messages?c=${res.data.conversationId}`);
          else if (!res.ok) toast.error(translateKey(t, res.error));
        })
      }
    >
      {!pending && <MessageSquare aria-hidden />} {label}
    </Button>
  );
}
