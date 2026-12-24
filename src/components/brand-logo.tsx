import Image from "next/image";
import Link from "next/link";
import type { SiteSettings } from "@/lib/site-settings";
export function BrandLogo({ site }: { site: SiteSettings }) {
  return <Link href="/" className="brand brand-logo" aria-label={`${site.brandName} home`}>
    {site.logoUrl ? <Image src={site.logoUrl} alt={site.brandName} width={110} height={59} /> : <strong>{site.brandName}</strong>}
  </Link>;
}

