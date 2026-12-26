import type { Metadata } from "next";
import { store } from "@/lib/cms";
import templates from "../../cms-hotfram/seo-templates.cjs";

export type FaqItem = { question: string; answer: string };
export type Seo = { faqs?: FaqItem[]; title?: string; description?: string; h1?: string; noIndex?: boolean };
export type TemplateKind = "frame" | "story" | "page";
export type SiteSeo = { siteUrl?: string; home?: Seo; frames?: Seo; stories?: Seo; templates?: Partial<Record<TemplateKind,Seo>> };
export type SeoVariables = { name: string; brand: string; price?: string; category?: string; description?: string };
const defaultOrigin = "https://hotframe-seven.vercel.app";
export function originFor(value?: string) {
  try { const url = new URL(value || process.env.SITE_URL || defaultOrigin); if (url.protocol === "https:" && !url.username && !url.password) return url.origin; } catch {}
  return defaultOrigin;
}
export async function getSeoSite() {
  const site = await store.get("settings", "site");
  const seo = (site?.seo || {}) as SiteSeo;
  return { origin: originFor(seo.siteUrl), image: String((Array.isArray(site?.heroSlides) ? site.heroSlides.find((s: {type?:string})=>s.type==="image")?.src : "") || site?.heroImage || ""), brand: String(site?.brandName || "Hot Wheels Frames"), seo };
}
export function resolveSeo(record: Seo|undefined, template: Seo|undefined, vars: SeoVariables): Seo {
  const values: Record<string,string> = {name:vars.name,brand:vars.brand,price:vars.price||"",category:vars.category||"",description:vars.description||""};
  const expand = (value: string) => value.replace(/\{\{\s*(name|brand|price|category|description)\s*\}\}/g, (_,key:string)=>values[key]);
  const faqs=template?.faqs?.length?template.faqs:record?.faqs||[];
  return {title:expand(record?.title||template?.title||""),description:expand(record?.description||template?.description||""),
    h1:expand(record?.h1||template?.h1||""),noIndex:record?.noIndex,
    faqs:faqs.map(f=>({question:expand(f.question),answer:expand(f.answer)})).filter(f=>f.question.trim()&&f.answer.trim())};
}
export function contentSeo(kind: TemplateKind, record: Seo|undefined, site: Awaited<ReturnType<typeof getSeoSite>>, vars: Omit<SeoVariables,"brand">) {
  const fallback=templates[kind];
  const template=site.seo.templates?.[kind]||fallback;
  return resolveSeo(record,{title:template.title||fallback.title,description:template.description||fallback.description,h1:template.h1||fallback.h1,faqs:template.faqs?.length?template.faqs:fallback.faqs},{...vars,brand:site.brand});
}
export function absolute(origin: string, path: string) {
  return new URL(path.startsWith("/") && !path.startsWith("//") ? path : "/", origin).toString();
}
export function pageMetadata(origin: string, path: string, fallback: {title: string; description: string; image?: string}, seo: Seo = {}): Metadata {
  const title = seo.title || fallback.title;
  const description = seo.description || fallback.description;
  const image = fallback.image;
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
  const seo=contentSeo("page",page.seo as Seo,site,{name:String(page.title),description:String(page.intro)});
  return pageMetadata(site.origin, "/" + id, { title: String(page.title) + " | " + site.brand, description: String(page.intro) }, seo);
}
