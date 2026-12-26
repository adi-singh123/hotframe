import type { Metadata } from "next";
import Image from "next/image";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageFaq } from "@/components/page-faq";
import Link from "next/link";
import { notFound } from "next/navigation";
import { store } from "@/lib/cms";
import { absolute, contentSeo, getSeoSite, JsonLd, pageMetadata, webpage, type Seo } from "@/lib/seo";
export const dynamic = "force-dynamic";
type Props={params:Promise<{id:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {id}=await params;
  if(!/^[a-zA-Z0-9-]{1,100}$/.test(id))return {robots:{index:false}};
  const [story,site]=await Promise.all([store.get("stories",id),getSeoSite()]);
  if(!story?.published)return {robots:{index:false}};
  const description=String(story.body||story.title).replace(/s+/g," ").slice(0,160);
  const seo=contentSeo("story",story.seo as Seo,site,{name:String(story.title),category:String(story.category),description});
  return pageMetadata(site.origin,"/stories/"+id,{title:String(story.title)+" | "+site.brand,description,image:String(story.imageUrl||site.logoImage)},seo);
}
export default async function StoryPage({params}:Props){
  const {id}=await params;
  if(!/^[a-zA-Z0-9-]{1,100}$/.test(id))notFound();
  const [story,site]=await Promise.all([store.get("stories",id),getSeoSite()]);
  if(!story?.published)notFound();
  const seo=contentSeo("story",story.seo as Seo,site,{name:String(story.title),category:String(story.category),description:String(story.body||story.title).replace(/s+/g," ").slice(0,160)});
  const path="/stories/"+id;
  const name=String(story.title);
  const description=seo.description||String(story.body||story.title).slice(0,160);
  const article={"@context":"https://schema.org","@type":"Article",headline:name,description,mainEntityOfPage:absolute(site.origin,path),...(story.imageUrl?{image:absolute(site.origin,String(story.imageUrl))}:{})};
  return <><JsonLd data={article}/><JsonLd data={webpage(site.origin,path,name,description)}/>
    <Breadcrumbs origin={site.origin} items={[{name:"Home",path:"/"},{name:"Stories",path:"/stories"},{name:String(story.title),path}]}/>
    <main className="info-page"><Link href="/stories" className="detail-back">← Back to stories</Link>
      <p className="eyebrow">{String(story.category)}</p><h1>{seo?.h1||String(story.title)}</h1>
      {typeof story.imageUrl==="string"&&story.imageUrl&&<Image src={story.imageUrl} alt={String(story.title)} width={900} height={550} className="story-detail-image"/>}
      {typeof story.body==="string"&&story.body&&<p className="story-body">{story.body}</p>}
      <PageFaq seo={seo} defaults={[{question:"Where can I read more stories?",answer:"Visit the Stories page to browse the other published stories."}]}/>
    </main></>;
}
