"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { addCustomerNote, deleteCustomerNote, updateCustomer } from "@/actions/crm";
import { errProps, useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { CURRENCIES, CUSTOMER_STATUSES } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/provider";
import { translateKey } from "@/lib/i18n/translate";
import type { Customer } from "@/lib/types";

export function CustomerPipelineForm({ customer }: { customer: Pick<Customer, "id" | "status" | "next_follow_up" | "potential_value" | "currency"> }) {
  const { t } = useI18n();
  const router = useRouter();
  const { pending, errors, onSubmit } = useActionForm(updateCustomer, { successMessage: t.crm.detailsSaved, onSuccess: () => router.refresh() });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <input type="hidden" name="id" value={customer.id} />
      <Field label={t.crm.stage} htmlFor="p_status" error={errors.status}>
        <Select id="p_status" name="status" defaultValue={customer.status}>
          {CUSTOMER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t.status.customer[s]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t.crm.nextFollowUp} htmlFor="p_follow" error={errors.next_follow_up} optional optionalLabel={t.common.optional}>
        <Input id="p_follow" name="next_follow_up" type="date" defaultValue={customer.next_follow_up ?? ""} {...errProps(errors, "next_follow_up")} />
      </Field>
      <div className="grid grid-cols-[1fr_96px] gap-2">
        <Field label={t.crm.potentialValue} htmlFor="p_value" error={errors.potential_value} optional optionalLabel={t.common.optional}>
          <Input id="p_value" name="potential_value" type="number" inputMode="decimal" min={0} step="0.01" defaultValue={customer.potential_value ?? ""} {...errProps(errors, "potential_value")} />
        </Field>
        <Field label={t.rfq.currency} htmlFor="p_currency">
          <Select id="p_currency" name="currency" defaultValue={customer.currency}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Button type="submit" loading={pending} className="w-full">
        {t.crm.saveDetails}
      </Button>
    </form>
  );
}

export function AddNoteForm({ customerId }: { customerId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const { pending, errors, onSubmit } = useActionForm(addCustomerNote, {
    successMessage: t.crm.noteAdded,
    onSuccess: () => {
      formRef.current?.reset();
      router.refresh();
    },
  });
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-2">
      <input type="hidden" name="customer_id" value={customerId} />
      <Textarea name="body" rows={3} maxLength={4000} placeholder={t.crm.notePlaceholder} aria-label={t.crm.addNote} {...errProps(errors, "body")} />
      {errors.body && <p className="text-xs text-danger">{errors.body}</p>}
      <div className="flex justify-end">
        <Button type="submit" size="sm" loading={pending}>
          {t.crm.addNote}
        </Button>
      </div>
    </form>
  );
}

export function DeleteNoteButton({ noteId, customerId }: { noteId: string; customerId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [, startTransition] = useTransition();
  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={t.common.delete}>
          <Trash2 />
        </Button>
      }
      title={t.crm.deleteNoteTitle}
      confirmLabel={t.common.delete}
      onConfirm={async () => {
        const res = await deleteCustomerNote(noteId, customerId);
        if (res.ok) {
          toast.success(t.crm.noteDeleted);
          startTransition(() => router.refresh());
        } else toast.error(translateKey(t, res.error));
      }}
    />
  );
}
