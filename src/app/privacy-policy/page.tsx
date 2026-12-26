import { managedMetadata } from "@/lib/seo";
import { ManagedInfoPage } from "@/components/managed-info-page";
export const generateMetadata = () => managedMetadata("privacy-policy");
export const dynamic = "force-dynamic";
export default function Page() { return <ManagedInfoPage id="privacy-policy" />; }
