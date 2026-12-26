import Image from "next/image";
import Link from "next/link";
import type { SiteSettings } from "@/lib/site-settings";
export function BrandLogo({ site, iconOnly = false }: { site: SiteSettings; iconOnly?: boolean }) {
  return <Link href="/" className={"brand brand-logo" + (iconOnly ? " brand-logo-header" : "")} aria-label={`${site.brandName} home`}>
    {site.logoUrl ? <Image src={site.logoUrl} alt={site.brandName} width={110} height={59} /> : <Image src="/hotframe-mark.svg" alt="" width={88} height={64} unoptimized />}
  </Link>;
}

