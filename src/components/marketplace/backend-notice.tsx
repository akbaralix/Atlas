import { PlugZap } from "lucide-react";
import { Notice } from "@/components/ui/misc";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function BackendNotice({ t, className }: { t: Dictionary; className?: string }) {
  return (
    <Notice icon={PlugZap} tone="warning" title={t.common.backendMissingTitle} className={className}>
      {t.common.backendMissingDesc}
    </Notice>
  );
}
