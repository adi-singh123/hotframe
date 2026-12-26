import { AccountControls } from "@/components/account-controls";
import { BrandLogo } from "@/components/brand-logo";
import type { SiteSettings } from "@/lib/site-settings";
export function SiteHeader({ site }: { site: SiteSettings }) {
  return <header className="site-header"><BrandLogo site={site} iconOnly /><AccountControls /></header>;
}
