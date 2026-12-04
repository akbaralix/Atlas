"use client";

import { useCallback, useState, useTransition } from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/provider";
import { translateFieldErrors, translateKey } from "@/lib/i18n/translate";
import type { ActionResult } from "@/lib/types";

/**
 * Wraps a server action that takes FormData: tracks pending state, translates
 * field errors and shows success / error toasts.
 */
export function useActionForm<T>(
  action: (formData: FormData) => Promise<ActionResult<T>>,
  opts: { successMessage?: string; onSuccess?: (data: T | undefined) => void } = {},
) {
  const { t } = useI18n();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [rawErrors, setRawErrors] = useState<Record<string, string>>({});

  const submit = useCallback(
    (formData: FormData) => {
      startTransition(async () => {
        try {
          const result = await action(formData);
          if (result.ok) {
            setErrors({});
            setRawErrors({});
            if (opts.successMessage) toast.success(opts.successMessage);
            opts.onSuccess?.(result.data);
          } else {
            setRawErrors(result.fieldErrors ?? {});
            setErrors(translateFieldErrors(t, result.fieldErrors));
            toast.error(translateKey(t, result.error));
          }
        } catch {
          toast.error(t.errors.generic);
        }
      });
    },
    [action, opts, t],
  );

  const onSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      submit(new FormData(e.currentTarget));
    },
    [submit],
  );

  // Re-translate field errors if the language changes while they are shown.
  const translated = Object.keys(rawErrors).length ? translateFieldErrors(t, rawErrors) : errors;

  return { pending, errors: translated, onSubmit, submit, setErrors };
}

/** Accessibility props for an input with a possible error. */
export function errProps(errors: Record<string, string>, name: string) {
  return errors[name]
    ? { "aria-invalid": true as const, "aria-describedby": `${name}-error` }
    : {};
}
