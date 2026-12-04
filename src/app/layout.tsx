import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { Toaster } from "sonner";
import { getI18n } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/provider";
import { siteUrl } from "@/lib/env";
import { isIndexingAllowed, NO_INDEX, OG_LOCALE, SITE_NAME } from "@/lib/seo";

// Self-hosted by next/font (no request to Google at runtime). Poppins has no
// Cyrillic glyphs, so Russian text falls back to the system font stack.
const poppins = Poppins({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-poppins",
});

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getI18n();
  return {
    // Production domain comes from NEXT_PUBLIC_SITE_URL; every canonical,
    // hreflang, Open Graph and sitemap URL is resolved against it.
    metadataBase: new URL(siteUrl()),
    applicationName: SITE_NAME,
    title: { default: t.seo.defaultTitle, template: `%s · ${SITE_NAME}` },
    description: t.seo.defaultDescription,
    openGraph: { siteName: SITE_NAME, type: "website", locale: OG_LOCALE[locale] },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false, email: false, address: false },
    ...(isIndexingAllowed() ? {} : { robots: NO_INDEX }),
  };
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getI18n();
  return (
    <html lang={locale} className={`${poppins.variable} h-full`}>
      <body className="flex min-h-full flex-col bg-background text-foreground antialiased">
        <I18nProvider locale={locale} dictionary={t}>
          {children}
        </I18nProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            classNames: {
              toast: "!rounded-lg !border !border-border !shadow-elevated !font-sans !text-[13px]",
            },
          }}
          richColors
          closeButton
        />
      </body>
    </html>
  );
}
