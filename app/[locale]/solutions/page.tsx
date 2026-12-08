import { getTranslations, setRequestLocale } from "next-intl/server";
import { toLocale } from "@/i18n/locale";
import { pageMetadata, absoluteUrl, localizedPath } from "@/lib/seo";
import { crewHref, routes, serviceHref } from "@/lib/site";
import { Link } from "@/i18n/navigation";
import { listServices } from "@/lib/content/services";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { BrandIcon, type IconName } from "@/components/ui/BrandArt";
import { NeonHeadline } from "@/components/ui/NeonHeadline";
import { FinalCTA } from "@/components/home/Sections";
import { JsonLd } from "@/components/seo/JsonLd";

// Same order as solutionsPage.capabilities: Frontend, Backend, Cloud & DevOps, AI & Data, Quality, eCommerce.
const CAP_ICONS: IconName[] = ["frontend", "backend", "cloud-devops", "ai-data", "quality", "ecommerce"];

export async function generateMetadata({ params }: PageProps<"/[locale]/solutions">) {
  return pageMetadata(toLocale((await params).locale), "solutions", routes.solutions);
}

export default async function SolutionsPage({ params }: PageProps<"/[locale]/solutions">) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations("solutionsPage");
  const tc = await getTranslations("cta");
  const caps = t.raw("capabilities") as { area: string; stack: string }[];
  const ts = await getTranslations("servicesPage");
  const pages = await listServices();
  const groups = [
    { label: ts("servicesLabel"), items: pages.filter((p) => p.kind === "service") },
    { label: ts("technologiesLabel"), items: pages.filter((p) => p.kind === "technology") },
  ].filter((g) => g.items.length > 0);

  const services = [
    { key: "staffAug", icon: "staff-augmentation" as IconName, list: t.raw("staffAug.list") as string[], cta: tc("requestSpecialists") },
  ] as const;

  return (
    <>
      <PageHero title={t("title")} intro={t("intro")} accent="blue" />
      <Section className="pt-0 lg:pt-0">
        <div className="grid gap-5">
          {services.map(({ key, icon, list, cta }, i) => (
            <Reveal key={key} delay={i * 60}>
              <article id={key} className="card grid gap-8 p-7 sm:p-10 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-6">
                  <span className="flex size-14 items-center justify-center rounded-2xl border border-line bg-white/[0.03]">
                    <BrandIcon name={icon} size={40} />
                  </span>
                  <h2 className="h2 mt-8 text-[clamp(1.75rem,3vw,2.5rem)]"><NeonHeadline text={t(`${key}.title`)} /></h2>
                  <p className="mt-4 text-lg text-muted">{t(`${key}.body`)}</p>
                  <div className="mt-8">
                    <ButtonLink href={crewHref()} variant="secondary" arrow>
                      {cta}
                    </ButtonLink>
                  </div>
                </div>
                {list.length > 0 && (
                  <div className="lg:col-span-5 lg:col-start-8">
                    <ul className="grid gap-3">
                      {list.map((li) => (
                        <li key={li} className="flex gap-3 border-b border-line pb-3 text-fg/90">
                          <span aria-hidden="true" className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-cyan shadow-[0_0_8px_var(--color-cyan)]" />
                          {li}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section labelledBy="caps-title" className="border-t border-line">
        <h2 id="caps-title" className="h2"><NeonHeadline text={t("capabilitiesTitle")} /></h2>
        <dl className="mt-12 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {caps.map((c, i) => (
            <div key={c.area} className="bg-bg p-7">
              <BrandIcon name={CAP_ICONS[i] ?? "specialists"} size={36} className="mb-5" />
              <dt className="font-display text-xl font-semibold tracking-tight">{c.area}</dt>
              <dd className="mt-2 font-mono text-sm text-muted">{c.stack}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {groups.length > 0 && (
        <Section labelledBy="services-list-title" className="border-t border-line">
          <h2 id="services-list-title" className="h2"><NeonHeadline text={ts("listTitle")} /></h2>
          <p className="lead mt-4">{ts("listIntro")}</p>
          <div className="mt-12 grid gap-10 lg:grid-cols-2">
            {groups.map((g) => (
              <div key={g.label}>
                <h3 className="eyebrow">{g.label}</h3>
                <ul className="mt-5 divide-y divide-line border-y border-line">
                  {g.items.map((p) => (
                    <li key={p.id}>
                      <Link href={serviceHref(p.id)} className="group flex min-h-14 items-center justify-between gap-6 py-3 font-display text-lg font-medium tracking-tight transition-colors hover:text-cyan sm:text-xl">
                        {p[locale].navLabel}
                        <span aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-1">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      )}

      <FinalCTA />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": services.map(({ key }) => ({
            "@type": "Service",
            name: t(`${key}.title`),
            description: t(`${key}.body`),
            serviceType: "IT staff augmentation",
            areaServed: ["PL", "DE", "AT", "CH", "GB", "EU"],
            provider: { "@type": "Organization", name: "Jelly Labs", url: absoluteUrl("/") },
            url: absoluteUrl(`${localizedPath(locale, routes.solutions)}#${key}`),
          })),
        }}
      />
    </>
  );
}
