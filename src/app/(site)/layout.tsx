import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getSession } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [session, t] = await Promise.all([getSession(), getDictionary()]);
  return (
    <>
      <a
        href="#main-content"
        className="sr-only rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50"
      >
        {t.common.skipToContent}
      </a>
      <SiteHeader isAuthed={Boolean(session.userId)} />
      <main id="main-content" tabIndex={-1} className="relative isolate flex-1 focus:outline-none">
        <div className="bg-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] opacity-70" aria-hidden />
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
