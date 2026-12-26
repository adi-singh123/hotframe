import Image from "next/image";
import Link from "next/link";
import type { SiteSettings } from "@/lib/site-settings";
export function BrandLogo({ site, iconOnly = false }: { site: SiteSettings; iconOnly?: boolean }) {
  return <Link href="/" className={"brand brand-logo" + (iconOnly ? " brand-logo-header" : "")} aria-label={`${site.brandName} home`}>
    {site.logoUrl ? <Image src={site.logoUrl} alt={site.brandName} width={220} height={106} /> : <Image src="/hotframe-logo.png" alt="" width={220} height={106} />}
  </Link>;
}

