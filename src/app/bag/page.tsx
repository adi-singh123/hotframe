import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageFaq } from "@/components/page-faq";
import { getSeoSite } from "@/lib/seo";
import { BagView } from "@/components/bag-view";
export const metadata = { title: "Your bag", robots: { index: false, follow: false } };
export default async function BagPage() {
  const site=await getSeoSite();
  return <><Breadcrumbs origin={site.origin} items={[{name:"Home",path:"/"},{name:"Your bag",path:"/bag"}]}/><BagView><PageFaq defaults={[{question:"How do I see my bag?",answer:"Sign in to view and update the frames in your bag."}]}/></BagView></>;
}
