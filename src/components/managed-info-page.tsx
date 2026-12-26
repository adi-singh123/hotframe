import { store } from "@/lib/cms";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageFaq } from "@/components/page-faq";
import { InfoPage } from "@/components/info-page";
import { notFound } from "next/navigation";
import { contentSeo, getSeoSite, JsonLd, webpage, type Seo } from "@/lib/seo";
type PageContent = { title:string; intro:string; sections:{title:string;text:string}[]; published:boolean; seo?:Seo };
export async function ManagedInfoPage({id}:{id:string}) {
  const [record,site,seoSite]=await Promise.all([store.get("pages",id),store.get("settings","site"),getSeoSite()]);
  const page=record as PageContent|null;
  if(!page?.published)notFound();
  const seo=contentSeo("page",page.seo,seoSite,{name:page.title,description:page.intro});
  const name=page.title;
  const description=seo.description||page.intro;
  return <><JsonLd data={webpage(seoSite.origin,"/"+id,name,description)}/>
    <Breadcrumbs origin={seoSite.origin} items={[{name:"Home",path:"/"},{name:page.title,path:"/"+id}]}/>
    <InfoPage title={seo.h1||page.title} intro={page.intro} sections={page.sections} contactEmail={id==="contact"?String(site?.supportEmail||""):""}><PageFaq seo={seo} defaults={[{question:"What does "+page.title+" cover?",answer:page.intro}]}/></InfoPage></>;
}
