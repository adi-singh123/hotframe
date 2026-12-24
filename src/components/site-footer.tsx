import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";
import type { SiteSettings } from "@/lib/site-settings";
export function SiteFooter({ site, pages }: { site: SiteSettings; pages: { id: string; title: string }[] }) {
  return <footer className="site-footer shared-footer">
    <div className="footer-brand-block"><BrandLogo site={site} /><p>{site.footerDescription}</p></div>
    <nav aria-label="Footer navigation">{pages.map(page => <Link key={page.id} href={`/${page.id}`}>{page.title}</Link>)}</nav>
    <span>© {site.brandName}</span>
  </footer>;
}

