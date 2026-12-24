import { store } from "@/lib/cms";
export type SiteSettings = { brandName: string; footerDescription: string; supportEmail: string; logoUrl: string };
export async function getSiteSettings(): Promise<SiteSettings> {
  const site = await store.get("settings", "site");
  return { brandName: String(site?.brandName || "Hot Wheels Frames"), footerDescription: String(site?.footerDescription || ""), supportEmail: String(site?.supportEmail || ""), logoUrl: String(site?.logoUrl || "") };
}

