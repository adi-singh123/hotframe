import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";

const links = [
  ["About us", "/about"], ["Contact", "/contact"],
  ["Privacy policy", "/privacy-policy"], ["Terms of service", "/terms"],
  ["Shipping & returns", "/shipping-returns"],
];

export function SiteFooter() {
  return (
    <footer className="site-footer shared-footer">
      <div className="footer-brand-block">
        <BrandLogo />
        <p>Explore and order car frames for your collection.</p>
      </div>
      <nav aria-label="Footer navigation">{links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</nav>
      <span>© 2026 Hot Wheels Frames</span>
    </footer>
  );
}

