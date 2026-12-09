import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { routes, serviceHref } from "@/lib/site";
import { absoluteUrl, localizedPath } from "@/lib/seo";
import { listServices } from "@/lib/content/services";

// Every public route in both locales, with hreflang alternates. Status pages (check-inbox/confirm/confirmed) are excluded.
const PUBLIC = [routes.home, routes.solutions, routes.forDevelopers, routes.careers, routes.about, routes.jellyList, routes.contact, routes.privacy, routes.cookies, routes.legalNotice];

const priority = (path: string) => (path === "/" ? 1 : path === routes.solutions || path.startsWith("/services/") ? 0.9 : path === routes.careers ? 0.8 : 0.7);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const services = (await listServices()).map((s) => serviceHref(s.id));
  return [...PUBLIC, ...services].flatMap((path) =>
    routing.locales.map((locale) => ({
      url: absoluteUrl(localizedPath(locale, path)),
      alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(localizedPath(l, path))])) },
      changeFrequency: "weekly" as const,
      priority: priority(path),
    })),
  );
}
