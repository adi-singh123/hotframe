import Image from "next/image";
import Link from "next/link";

export function BrandLogo() {
  return <Link href="/" className="brand brand-logo" aria-label="Hot Wheel Carframe home"><Image src="/media/brand-logo.webp" alt="Hot Wheel Carframe" width={110} height={59} /></Link>;
}

