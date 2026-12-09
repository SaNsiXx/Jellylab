import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/site";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import { AnalyticsScripts } from "@/components/consent/AnalyticsScripts";
import { MicroInteractions } from "@/components/ui/MicroInteractions";
import "../globals.css";
import { toLocale } from "@/i18n/locale";
import { ogLocale } from "@/lib/seo";

// next/font self-hosts at build time: no requests to Google from the visitor's browser (GDPR).
const display = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});
const body = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
  // Body text is never the LCP element (the Space Grotesk H1 is), so don't compete for early bandwidth.
  preload: false,
});

export const viewport: Viewport = {
  themeColor: "#07080D",
  colorScheme: "dark",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("homeTitle"), template: `%s — ${t("siteName")}` },
    description: t("homeDescription"),
    applicationName: t("siteName"),
    openGraph: { siteName: t("siteName"), type: "website", ...ogLocale(locale) },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations("a11y");

  return (
    <html lang={locale} className={`${display.variable} ${body.variable}`}>
      <body className="min-h-dvh overflow-x-clip">
        {/* Living backdrop: drifting jelly auras + passing signals (see .lab-bg in globals.css). */}
        <div aria-hidden="true" className="lab-bg">
          <span className="aura aura-electric" />
          <span className="aura aura-acid" />
          <span className="aura aura-heat" />
          <span className="signal signal-cyan" />
          <span className="signal signal-green" />
          <span className="signal signal-red" />
        </div>
        <NextIntlClientProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-fg focus:px-5 focus:py-3 focus:font-semibold focus:text-bg"
          >
            {t("skipToContent")}
          </a>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <SiteFooter />
          <ConsentBanner />
          <AnalyticsScripts />
          <MicroInteractions />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
