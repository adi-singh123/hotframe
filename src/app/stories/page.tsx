import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageFaq } from "@/components/page-faq";
import { getPublishedStories } from "@/lib/content";
import { getSeoSite, JsonLd, pageMetadata, webpage } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function generateMetadata():Promise<Metadata>{
  const site=await getSeoSite();
  return pageMetadata(site.origin,"/stories",{title:"Stories | "+site.brand,description:"Read stories and inspiration for car frame collectors."},site.seo.stories);
}
export default async function StoriesPage(){
  const [stories,site]=await Promise.all([getPublishedStories(),getSeoSite()]);
  const heading=site.seo.stories?.h1||"Stories";
  return <><JsonLd data={webpage(site.origin,"/stories",site.seo.stories?.schemaName||heading,site.seo.stories?.schemaDescription||site.seo.stories?.description||"Stories and inspiration for collectors.")}/>
    <Breadcrumbs origin={site.origin} items={[{name:"Home",path:"/"},{name:"Stories",path:"/stories"}]}/>
    <main className="info-page"><h1>{heading}</h1>{stories.length?stories.map(story=><section key={story.id}><p className="eyebrow">{story.category}</p><h2><Link href={"/stories/"+story.id}>{story.title}</Link></h2></section>):<p>No stories are available yet.</p>}<PageFaq seo={site.seo.stories} defaults={[{question:"What can I find in Stories?",answer:"Read the published stories and inspiration for car frame collectors."}]}/></main></>;
}
