import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageFaq } from "@/components/page-faq";
import { FrameDetail } from "@/components/frame-detail";
import { getPublishedFrames } from "@/lib/content";
import { frameSlug } from "@/lib/frame-slug";
import { absolute, breadcrumb, getSeoSite, JsonLd, pageMetadata, webpage } from "@/lib/seo";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug}=await params;
  const [frames,site]=await Promise.all([getPublishedFrames(),getSeoSite()]);
  const frame=frames.find(item=>frameSlug(item.model)===slug);
  if(!frame)return {robots:{index:false}};
  return pageMetadata(site.origin,"/"+slug,{title:frame.model+" | "+site.brand,description:"Explore "+frame.model+" frame, product details and price at "+site.brand+".",image:frame.imageUrl},frame.seo);
}
export default async function FramePage({ params }: Props) {
  const {slug}=await params;
  const [frames,site]=await Promise.all([getPublishedFrames(),getSeoSite()]);
  const frame=frames.find(item=>frameSlug(item.model)===slug);
  if(!frame)notFound();
  const related=frames.filter(item=>item.category===frame.category && item.id!==frame.id);
  const path="/"+slug;
  const name=frame.seo?.schemaName||frame.model;
  const description=frame.seo?.schemaDescription||frame.seo?.description||"Explore "+frame.model+" frame at "+site.brand+".";
  const product={"@context":"https://schema.org","@type":"Product","@id":absolute(site.origin,path)+"#product",name,description,category:frame.category,
    ...(frame.imageUrl?{image:[frame.imageUrl,...(frame.imageUrls||[])].map(x=>absolute(site.origin,x))}:{}),
    offers:{"@type":"Offer",url:absolute(site.origin,path),priceCurrency:"INR",price:frame.priceAmount}};
  return <><JsonLd data={product}/><JsonLd data={webpage(site.origin,path,name,description)}/>
    <JsonLd data={breadcrumb(site.origin,[{name:"Home",path:"/"},{name:"Frames",path:"/frames"},{name:frame.model,path}])}/>
    <FrameDetail key={frame.id} frame={frame} related={related}><PageFaq seo={frame.seo} defaults={[{question:"How much does "+frame.model+" cost?",answer:"The listed price is "+frame.price+"."},{question:"How do I order this frame?",answer:"Add the frame to your bag and sign in to continue with your order."}]}/></FrameDetail></>;
}
