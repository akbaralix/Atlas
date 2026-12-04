import { CheckCircle2 } from "lucide-react";
import Image from "next/image";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Logo } from "@/components/layout/logo";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n/server";
import { NO_INDEX } from "@/lib/seo";

// Sign-in, registration, password and onboarding pages are never indexed.
export const metadata: Metadata = { robots: NO_INDEX };

const PANEL_IMAGE = "https://images.unsplash.com/photo-1768745800951-d4a44467774f?auto=format&fit=crop&w=1400&q=80";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getDictionary();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <LanguageSwitcher compact />
        </div>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
        <p className="text-center text-xs text-subtle">{t.common.tagline}</p>
      </div>
      {/* Pinned to the viewport on desktop: only the form column scrolls. */}
      <aside className="relative hidden overflow-hidden bg-navy lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start">
        <Image src={PANEL_IMAGE} alt="" fill loading="eager" sizes="50vw" className="object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/75 to-primary/30" />
        <div className="pointer-events-none absolute -right-24 top-1/4 size-96 rounded-full bg-primary/40 blur-3xl" aria-hidden />
        <div className="relative flex h-full flex-col justify-end p-12 xl:p-16">
          <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight text-white">{t.auth.panelTitle}</h2>
          <ul className="mt-8 space-y-3.5">
            {t.auth.panelPoints.map((p) => (
              <li key={p} className="flex items-center gap-3 text-[15px] text-white/85">
                <CheckCircle2 className="size-5 text-[#a99cff]" aria-hidden /> {p}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
