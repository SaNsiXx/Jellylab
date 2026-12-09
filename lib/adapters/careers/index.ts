import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Locale } from "@/i18n/routing";

// Job offers for /careers. One JSON file per offer in content/careers/, edited in the content panel
// (/keystatic → Careers) or by hand. Only `published` offers are shown; `sample` offers (placeholders)
// appear on local / preview deployments with a badge and are hidden on the live site (DEPLOY_ENV=production).

export type JobOffer = {
  id: string; // file name, used in ?offer=<id>
  title: Record<Locale, string>;
  summary: Record<Locale, string>;
  seniority: "junior" | "mid" | "senior" | "lead" | "architect";
  stack: string[];
  contractType: "b2b" | "employment" | "open";
  workModel: ("remote" | "hybrid" | "onsite")[];
  location: Record<Locale, string>;
  rate?: string;
  datePosted: string; // YYYY-MM-DD
  validThrough?: string; // YYYY-MM-DD
  sample: boolean;
};

type Text = { en: string; pl: string; de?: string };
/** German is optional in the content panel; until it is filled in, the English text is shown on /de. */
const withDe = (t: Text): Record<Locale, string> => ({ en: t.en, pl: t.pl, de: t.de?.trim() || t.en });

type OfferFile = Omit<JobOffer, "id" | "sample" | "stack" | "workModel" | "title" | "summary" | "location"> & {
  title: Text;
  summary: Text;
  location: Text;
  stack?: string[];
  workModel?: JobOffer["workModel"];
  published?: boolean;
  sample?: boolean;
};

const DIR = path.join(process.cwd(), "content", "careers");
const showSamples = process.env.DEPLOY_ENV !== "production";

export async function listJobOffers(): Promise<JobOffer[]> {
  let names: string[] = [];
  try {
    names = (await readdir(DIR)).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  const today = new Date().toISOString().slice(0, 10);
  const offers = await Promise.all(
    names.map(async (name): Promise<JobOffer | null> => {
      const f = JSON.parse(await readFile(path.join(DIR, name), "utf8")) as OfferFile;
      if (!f.published) return null;
      if (f.sample && !showSamples) return null;
      if (f.validThrough && f.validThrough < today) return null; // expired offers disappear automatically
      return {
        id: name.replace(/\.json$/, ""),
        title: withDe(f.title),
        summary: withDe(f.summary),
        seniority: f.seniority,
        stack: f.stack ?? [],
        contractType: f.contractType,
        workModel: f.workModel ?? [],
        location: withDe(f.location),
        rate: f.rate || undefined,
        datePosted: f.datePosted,
        validThrough: f.validThrough || undefined,
        sample: !!f.sample,
      };
    }),
  );
  return offers.filter((o): o is JobOffer => o !== null).sort((a, b) => b.datePosted.localeCompare(a.datePosted));
}
