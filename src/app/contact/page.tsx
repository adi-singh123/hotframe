import { managedMetadata } from "@/lib/seo";
import { ManagedInfoPage } from "@/components/managed-info-page";
export const generateMetadata = () => managedMetadata("contact");
export const dynamic = "force-dynamic";
export default function Page() { return <ManagedInfoPage id="contact" />; }
