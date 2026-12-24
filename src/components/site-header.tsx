import { AccountControls } from "@/components/account-controls";
import { BrandLogo } from "@/components/brand-logo";

export function SiteHeader() {
  return <header className="site-header"><BrandLogo /><AccountControls /></header>;
}
