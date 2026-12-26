import type { MetadataRoute } from "next";
import { store } from "@/lib/cms";
import { frameSlug } from "@/lib/frame-slug";
import { absolute, getSeoSite, type Seo } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getSeoSite();
  const [frames, stories, pages] = await Promise.all([store.list("frames"), store.list("stories"), store.list("pages")]);
  const entries: {path: string; seo?: Seo}[] = [
    {path:"/",seo:site.seo.home},{path:"/frames",seo:site.seo.frames},{path:"/stories",seo:site.seo.stories},
    ...frames.filter(x=>x.published && frameSlug(String(x.model))).map(x=>({path:"/"+frameSlug(String(x.model)),seo:x.seo as Seo})),
    ...stories.filter(x=>x.published && /^[a-zA-Z0-9-]{1,100}$/.test(String(x.id))).map(x=>({path:"/stories/"+x.id,seo:x.seo as Seo})),
    ...pages.filter(x=>x.published && ["about","contact","privacy-policy","terms","shipping-returns"].includes(String(x.id))).map(x=>({path:"/"+x.id,seo:x.seo as Seo})),
  ];
  return [...new Set(entries.filter(x=>!x.seo?.noIndex).map(x=>absolute(site.origin,x.path)))].map(url=>({url}));
}
