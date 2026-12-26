import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageFaq } from "@/components/page-faq";
import { FrameCard } from "@/components/frame-card";
import { getPublishedFrames } from "@/lib/content";
import { getSeoSite, JsonLd, pageMetadata, webpage } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function generateMetadata():Promise<Metadata>{
  const site=await getSeoSite();
  return pageMetadata(site.origin,"/frames",{title:"Car Frames | "+site.brand,description:"Browse collectible car frames and compare prices at "+site.brand+"."},site.seo.frames);
}
export default async function FramesPage(){
  const [frames,site]=await Promise.all([getPublishedFrames(),getSeoSite()]);
  const heading=site.seo.frames?.h1||"All frames";
  return <><JsonLd data={webpage(site.origin,"/frames",site.seo.frames?.schemaName||heading,site.seo.frames?.schemaDescription||site.seo.frames?.description||"Browse collectible car frames.")}/>
    <Breadcrumbs origin={site.origin} items={[{name:"Home",path:"/"},{name:"Frames",path:"/frames"}]}/>
    <main className="section"><h1>{heading}</h1>{frames.length?<div className="frame-grid">{frames.map(frame=><FrameCard key={frame.id} frame={frame} variant="quick"/>)}</div>:<p>No frames are available yet.</p>}<PageFaq seo={site.seo.frames} defaults={[{question:"How can I compare frames?",answer:"Browse the frames and open each product to see its price and details."}]}/></main></>;
}
