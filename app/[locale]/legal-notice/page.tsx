import { getTranslations, setRequestLocale } from "next-intl/server";
import { toLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/seo";
import { routes } from "@/lib/site";
import { legalEntity } from "@/lib/legal/entity";
import { NeonHeadline } from "@/components/ui/NeonHeadline";

// Legal notice / Nota prawna / Impressum: company data required on a company website (Polish Commercial
// Companies Code art. 206) and expected by DACH visitors. All values come from lib/legal/entity.ts.

export async function generateMetadata({ params }: PageProps<"/[locale]/legal-notice">) {
  return pageMetadata(toLocale((await params).locale), "legalNotice", routes.legalNotice);
}

export default async function LegalNoticePage({ params }: PageProps<"/[locale]/legal-notice">) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations("legalNotice");
  const e = legalEntity;
  const address = e.registeredAddress.replace(/Polska$/, { pl: "Polska", en: "Poland", de: "Polen" }[locale]);

  const rows: [string, React.ReactNode][] = [
    [t("provider"), <>{e.companyLegalName} (Jelly Labs)<br />{address}</>],
    [t("representedBy"), e.managingDirector ? `${e.managingDirector} — ${t("representedValue")}` : t("representedValue")],
    [t("register"), t("registerValue", { krs: e.krsNumber })],
    [t("taxIds"), `${e.taxId} · ${e.regon}`],
    [t("capital"), t("capitalValue")],
    [t("contact"), <a key="mail" href={`mailto:${e.contactEmail}`} className="underline underline-offset-4 hover:text-cyan">{e.contactEmail}</a>],
  ];

  return (
    <article className="container-jl pt-36 pb-24 lg:pt-44">
      <div className="mx-auto max-w-3xl">
        <h1 className="h2"><NeonHeadline text={t("title")} /></h1>
        <dl className="mt-10 divide-y divide-line border-y border-line">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-5 sm:grid-cols-3 sm:gap-6">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="sm:col-span-2">{value}</dd>
            </div>
          ))}
        </dl>
        <h2 className="h3 mt-12 text-2xl">{t("disputeTitle")}</h2>
        <p className="mt-3 text-muted">{t("disputeBody")}</p>
      </div>
    </article>
  );
}
