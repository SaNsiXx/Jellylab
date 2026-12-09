import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { toLocale } from "@/i18n/locale";
import { Link } from "@/i18n/navigation";
import { alternatesFor, absoluteUrl, localizedPath, ogImage, ogLocale } from "@/lib/seo";
import { crewHref, routes, serviceHref } from "@/lib/site";
import { getService, listServices } from "@/lib/content/services";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { NeonHeadline } from "@/components/ui/NeonHeadline";
import { FinalCTA } from "@/components/home/Sections";
import { JsonLd } from "@/components/seo/JsonLd";

// Markets each language version targets (schema.org areaServed).
const AREA_SERVED: Record<Locale, string[]> = { pl: ["PL"], de: ["DE", "AT", "CH"], en: ["PL", "DE", "AT", "CH", "GB", "NL", "SE", "DK", "NO", "FI", "IE", "BE", "FR"] };

// Only pages that exist in content/services are built; anything else is a 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  const services = await listServices();
  return routing.locales.flatMap((locale) => services.map((s) => ({ locale, slug: s.id })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/services/[slug]">): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = toLocale(raw);
  const s = await getService(slug);
  if (!s) return {};
  const c = s[locale];
  const path = serviceHref(s.id);
  return {
    title: { absolute: c.metaTitle },
    description: c.metaDescription,
    alternates: alternatesFor(locale, path),
    openGraph: {
      title: c.metaTitle,
      description: c.metaDescription,
      url: localizedPath(locale, path),
      ...ogLocale(locale),
      images: [ogImage(c.title, c.eyebrow)],
    },
    twitter: { card: "summary_large_image", title: c.metaTitle, description: c.metaDescription, images: [ogImage(c.title, c.eyebrow).url] },
  };
}

const paragraphs = (body: string) =>
  body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

export default async function ServicePage({ params }: PageProps<"/[locale]/services/[slug]">) {
  const { locale: raw, slug } = await params;
  const locale = toLocale(raw);
  setRequestLocale(locale);
  const s = await getService(slug);
  if (!s) notFound();
  const c = s[locale];
  const t = await getTranslations("servicesPage");
  const tc = await getTranslations("cta");
  const tn = await getTranslations("nav");
  const all = await listServices();
  const related = s.related.map((id) => all.find((x) => x.id === id)).filter((x) => x !== undefined);
  const url = absoluteUrl(localizedPath(locale, serviceHref(s.id)));

  return (
    <>
      <PageHero eyebrow={c.eyebrow} title={c.title} intro={c.intro} accent={s.kind === "technology" ? "green" : "blue"}>
        <div className="mt-10 flex flex-wrap gap-4">
          <ButtonLink href={crewHref()} arrow>
            {tc("requestSpecialists")}
          </ButtonLink>
          <ButtonLink href={routes.solutions} variant="secondary">
            {t("allServices")}
          </ButtonLink>
        </div>
      </PageHero>

      <Section className="pt-0 lg:pt-0">
        <div className="grid gap-14 lg:gap-20">
          {c.sections.map((sec, i) => (
            <Reveal key={sec.heading} delay={i * 40}>
              <div className="grid gap-6 lg:grid-cols-12 lg:gap-12">
                <h2 className="h3 text-2xl sm:text-3xl lg:col-span-4">{sec.heading}</h2>
                <div className="grid gap-4 text-lg text-muted lg:col-span-7 lg:col-start-6">
                  {paragraphs(sec.body).map((p) => (
                    <p key={p.slice(0, 40)}>{p}</p>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {c.highlights.length > 0 && (
        <Section labelledBy="svc-highlights" className="border-t border-line">
          <div className="grid gap-10 lg:grid-cols-12">
            <h2 id="svc-highlights" className="h2 lg:col-span-5"><NeonHeadline text={c.highlightsTitle} /></h2>
            <ul className="grid gap-3 lg:col-span-6 lg:col-start-7">
              {c.highlights.map((h) => (
                <li key={h} className="flex gap-3 border-b border-line pb-3 text-lg text-fg/90">
                  <span aria-hidden="true" className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-cyan shadow-[0_0_8px_var(--color-cyan)]" />
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </Section>
      )}

      {c.faq.length > 0 && (
        <Section labelledBy="svc-faq" className="border-t border-line">
          <div className="grid gap-10 lg:grid-cols-12">
            <h2 id="svc-faq" className="h2 lg:col-span-4"><NeonHeadline text={t("faqTitle")} /></h2>
            <div className="divide-y divide-line border-y border-line lg:col-span-8">
              {c.faq.map((i) => (
                <details key={i.q} className="group">
                  <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-5 font-display text-lg font-medium tracking-tight sm:text-xl [&::-webkit-details-marker]:hidden">
                    {i.q}
                    <span aria-hidden="true" className="relative size-5 shrink-0 text-muted transition-transform duration-[var(--duration-standard)] group-open:rotate-45">
                      <span className="absolute top-1/2 left-0 h-px w-5 bg-current" />
                      <span className="absolute top-0 left-1/2 h-5 w-px bg-current" />
                    </span>
                  </summary>
                  <p className="max-w-2xl pb-6 text-muted">{i.a}</p>
                </details>
              ))}
            </div>
          </div>
        </Section>
      )}

      {related.length > 0 && (
        <Section labelledBy="svc-related" className="border-t border-line">
          <h2 id="svc-related" className="h3 text-2xl sm:text-3xl">{t("relatedTitle")}</h2>
          <ul className="mt-8 flex flex-wrap gap-3">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={serviceHref(r.id)} className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-fg/90 transition-colors hover:border-cyan/60 hover:text-fg">
                  {r[locale].navLabel}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <FinalCTA />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Service",
              name: c.title,
              description: c.metaDescription,
              serviceType: c.navLabel,
              areaServed: AREA_SERVED[locale].map((name) => ({ "@type": "Country", name })),
              provider: { "@type": "Organization", name: "Jelly Labs", url: absoluteUrl("/") },
              url,
            },
            ...(c.faq.length > 0
              ? [{ "@type": "FAQPage", mainEntity: c.faq.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) }]
              : []),
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Jelly Labs", item: absoluteUrl(localizedPath(locale, routes.home)) },
                { "@type": "ListItem", position: 2, name: tn("solutions"), item: absoluteUrl(localizedPath(locale, routes.solutions)) },
                { "@type": "ListItem", position: 3, name: c.navLabel, item: url },
              ],
            },
          ],
        }}
      />
    </>
  );
}
