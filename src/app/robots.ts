import type { MetadataRoute } from "next";
import { absolute, getSeoSite } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default async function robots(): Promise<MetadataRoute.Robots> {
  const site=await getSeoSite();
  return { rules: {userAgent:"*",allow:"/",disallow:["/api/","/bag","/order/"]}, sitemap:absolute(site.origin,"/sitemap.xml"), host:site.origin };
}
