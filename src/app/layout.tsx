import { CustomerProvider } from "@/components/customer-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSiteSettings } from "@/lib/site-settings";
import { store } from "@/lib/cms";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  try { const site = await getSiteSettings(); return { title: site.brandName, description: site.footerDescription, icons: { icon: [{url:"/brand-icon",type:"image/png",sizes:"512x512"}], apple: [{url:"/brand-icon?size=180",sizes:"180x180"}] } }; }
  catch { return { title: "Hot Wheels Frames", icons: { icon: "/hotframe-mark.svg", apple: "/apple-touch-icon.png" } }; }
}
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let site = { brandName: "Hot Wheels Frames", footerDescription: "", supportEmail: "", logoUrl: "" };
  let pages: { id: string; title: string }[] = [];
  try {
    site = await getSiteSettings();
    pages = (await store.list("pages")).filter(p => p.published).map(p => ({ id: String(p.id), title: String(p.title) }));
  } catch { console.error("Site settings unavailable."); }
  return <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}><body className="min-h-full"><CustomerProvider><SiteHeader site={site} />{children}<SiteFooter site={site} pages={pages} /></CustomerProvider></body></html>;
}

