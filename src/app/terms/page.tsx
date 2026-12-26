import { managedMetadata } from "@/lib/seo";
import { ManagedInfoPage } from "@/components/managed-info-page";
export const generateMetadata = () => managedMetadata("terms");
export const dynamic = "force-dynamic";
export default function Page() { return <ManagedInfoPage id="terms" />; }
