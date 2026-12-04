"use client";

import { Eye, EyeOff, ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteProduct, setProductStatus } from "@/actions/products";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n/provider";
import { translateKey } from "@/lib/i18n/translate";
import type { ProductStatus } from "@/lib/types";
import { interpolate } from "@/lib/utils";

export function ProductRowActions({ id, title, status }: { id: string; title: string; status: ProductStatus }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const toggle = () =>
    startTransition(async () => {
      const next = status === "published" ? "draft" : "published";
      const res = await setProductStatus(id, next);
      if (res.ok) {
        toast.success(next === "published" ? t.products.publishedToast : t.products.unpublishedToast);
        router.refresh();
      } else toast.error(translateKey(t, res.error));
    });

  const remove = () =>
    startTransition(async () => {
      const res = await deleteProduct(id);
      if (res.ok) {
        toast.success(t.products.deleted);
        setConfirmOpen(false);
        router.refresh();
      } else toast.error(translateKey(t, res.error));
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={t.common.actions} disabled={pending}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/products/${id}/edit`}>
              <Pencil /> {t.common.edit}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={toggle}>
            {status === "published" ? <EyeOff /> : <Eye />} {status === "published" ? t.products.unpublish : t.products.publish}
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/marketplace/${id}`}>
              <ExternalLink /> {t.products.viewPublic}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-danger focus:text-danger" onSelect={() => setConfirmOpen(true)}>
            <Trash2 /> {t.common.delete}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={confirmOpen} onOpenChange={(o) => !pending && setConfirmOpen(o)}>
        <DialogContent title={t.products.deleteTitle} description={interpolate(t.products.deleteDesc, { title })} size="sm" closeLabel={t.common.close}>
          <DialogFooter className="mt-0">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={pending}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" onClick={remove} loading={pending}>
              {t.common.delete}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
