import { ProfileForm } from "@/components/profile-form";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { getSeoSite } from "@/lib/seo";

export const metadata = { title: "My profile", robots: { index: false, follow: false } };
export default async function ProfilePage() {
  const site = await getSeoSite();
  return <><Breadcrumbs origin={site.origin} items={[{name:"Home",path:"/"},{name:"My profile",path:"/profile"}]}/><ProfileForm/></>;
}
