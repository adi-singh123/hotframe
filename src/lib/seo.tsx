import type { Metadata } from "next";
import { store } from "@/lib/cms";

export type FaqItem = { question: string; answer: string };
export type Seo = { faqs?: FaqItem[]; title?: string; description?: string; h1?: string; image?: string; schemaName?: string; schemaDescription?: string; noIndex?: boolean };
export type SiteSeo = { siteUrl?: string; home?: Seo; frames?: Seo; stories?: Seo };
const defaultOrigin = "https://hotframe-seven.vercel.app";
export function originFor(value?: string) {
  try { const url = new URL(value || process.env.SITE_URL || defaultOrigin); if (url.protocol === "https:" && !url.username && !url.password) return url.origin; } catch {}
  return defaultOrigin;
}
export async function getSeoSite() {
  const site = await store.get("settings", "site");
  const seo = (site?.seo || {}) as SiteSeo;
  return { origin: originFor(seo.siteUrl), image: String((Array.isArray(site?.heroSlides) ? site.heroSlides.find((s: {type?:string})=>s.type==='image')?.src : '') || site?.heroImage || ''), brand: String(site?.brandName || "Hot Wheels Frames"), seo };
}
export function absolute(origin: string, path: string) {
  return new URL(path.startsWith("/") && !path.startsWith("//") ? path : "/", origin).toString();
}
export function pageMetadata(origin: string, path: string, fallback: {title: string; description: string; image?: string}, seo: Seo = {}): Metadata {
  const title = seo.title || fallback.title;
  const description = seo.description || fallback.description;
  const image = seo.image || fallback.image;
  const url = absolute(origin, path);
  return {
    title: { absolute: title }, description, alternates: { canonical: url },
    robots: { index: !seo.noIndex, follow: true },
    openGraph: { title, description, url, type: "website", ...(image ? { images: [{ url: absolute(origin, image), alt: seo.h1 || title }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [absolute(origin, image)] } : {}) },
  };
}
export function breadcrumb(origin: string, items: {name: string; path: string}[]) {
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: absolute(origin, item.path) })) };
}
export function webpage(origin: string, path: string, name: string, description: string) {
  return { "@context": "https://schema.org", "@type": "WebPage", "@id": absolute(origin, path) + "#webpage", url: absolute(origin, path), name, description };
}
export function JsonLd({ data }: { data: unknown }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
export async function managedMetadata(id: string): Promise<Metadata> {
  const [site, page] = await Promise.all([getSeoSite(), store.get("pages", id)]);
  if (!page?.published) return { robots: { index: false } };
  return pageMetadata(site.origin, "/" + id, { title: String(page.title) + " | " + site.brand, description: String(page.intro) }, page.seo as Seo);
}
