import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Locale } from "@/i18n/routing";

// Service / technology landing pages (/services/<id>). One JSON file per page in content/services/,
// edited in the content panel (/keystatic → Services) or by hand. Only `published` pages are built.

export type ServiceCopy = {
  navLabel: string; // short name for link lists, e.g. ".NET developers"
  metaTitle: string; // <title>, ~50–60 characters, with the main search phrase
  metaDescription: string; // ~140–160 characters
  eyebrow: string;
  title: string; // the H1
  intro: string;
  sections: { heading: string; body: string }[]; // body: paragraphs separated by a blank line
  highlightsTitle: string;
  highlights: string[];
  faq: { q: string; a: string }[];
};

export type ServicePage = {
  id: string;
  kind: "service" | "technology";
  order: number;
  related: string[];
  en: ServiceCopy;
  pl: ServiceCopy;
  de: ServiceCopy;
};

// German copy is optional in the file; until it is written, /de shows the English copy.
type ServiceFile = Omit<ServicePage, "id" | "related" | "order" | "de"> & {
  de?: ServiceCopy;
  published?: boolean;
  related?: string[];
  order?: number | null;
};

const DIR = path.join(process.cwd(), "content", "services");

export async function listServices(): Promise<ServicePage[]> {
  let names: string[] = [];
  try {
    names = (await readdir(DIR)).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  const pages = await Promise.all(
    names.map(async (name): Promise<ServicePage | null> => {
      const f = JSON.parse(await readFile(path.join(DIR, name), "utf8")) as ServiceFile;
      if (!f.published) return null;
      return { id: name.replace(/\.json$/, ""), kind: f.kind, order: f.order ?? 100, related: f.related ?? [], en: f.en, pl: f.pl, de: f.de ?? f.en };
    }),
  );
  return pages
    .filter((p): p is ServicePage => p !== null)
    .sort((a, b) => (a.kind === b.kind ? a.order - b.order : a.kind === "service" ? -1 : 1));
}

export async function getService(id: string): Promise<ServicePage | null> {
  return (await listServices()).find((s) => s.id === id) ?? null;
}

export const copyFor = (s: ServicePage, locale: Locale) => s[locale];
